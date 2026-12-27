import { CT_START, CT_THRESHOLD } from "./ct-costs";

/** Un dresseur de l'Aventure hors jauge : il attend que chacun de ses Pokémon ait joué. */
interface TrainerCadence {
  readonly team: Set<string>;
  waiting: Set<string>;
  active: boolean;
}

export class ChargeTimeTurnSystem {
  private readonly ctMap: Map<string, number>;
  private readonly getCtGain: (pokemonId: string) => number;
  private readonly trainers = new Map<string, TrainerCadence>();
  /** Fallen mons still ticking for the weather or zone they set: nobody waits for them. */
  private readonly fallen = new Set<string>();

  constructor(pokemonIds: string[], getCtGain: (pokemonId: string) => number) {
    this.ctMap = new Map(pokemonIds.map((id) => [id, CT_START]));
    this.getCtGain = getCtGain;
  }

  /**
   * Sort un dresseur de la jauge (plan 255) : il joue une fois par tour complet, juste après que
   * chacun de ses Pokémon encore debout a joué depuis son dernier tour.
   */
  registerTrainer(trainerId: string, teammateIds: readonly string[]): void {
    this.ctMap.delete(trainerId);
    const team = new Set(teammateIds);
    this.trainers.set(trainerId, { team, waiting: this.liveMembers(team), active: true });
  }

  /** Une copie indépendante, pour prédire la frise sans toucher au vrai ordre. */
  clone(): ChargeTimeTurnSystem {
    const copy = new ChargeTimeTurnSystem([], this.getCtGain);
    for (const [id, ct] of this.ctMap) {
      copy.ctMap.set(id, ct);
    }
    for (const id of this.fallen) {
      copy.fallen.add(id);
    }
    for (const [id, cadence] of this.trainers) {
      copy.trainers.set(id, {
        team: new Set(cadence.team),
        waiting: new Set(cadence.waiting),
        active: cadence.active,
      });
    }
    return copy;
  }

  /** Reste-t-il quelqu'un à faire jouer ? */
  hasActors(): boolean {
    return this.ctMap.size > 0 || [...this.trainers.values()].some((cadence) => cadence.active);
  }

  /** La jauge d'un acteur ; un dresseur, hors jauge, est toujours au seuil quand il joue. */
  ctOf(pokemonId: string): number {
    return this.ctMap.get(pokemonId) ?? CT_THRESHOLD;
  }

  getNextActorId(): string {
    for (const [trainerId, cadence] of this.trainers) {
      if (cadence.active && cadence.waiting.size === 0) {
        return trainerId;
      }
    }
    const MAX_TICKS = 10_000;
    let ticks = 0;

    while (ticks < MAX_TICKS) {
      const actorId = this.findActorAboveThreshold();
      if (actorId !== null) {
        return actorId;
      }
      this.tick();
      ticks++;
    }

    throw new Error("ChargeTimeTurnSystem: no actor found after max ticks");
  }

  onActionComplete(pokemonId: string, actionCost: number): void {
    const trainer = this.trainers.get(pokemonId);
    if (trainer !== undefined) {
      trainer.waiting = this.liveMembers(trainer.team);
      return;
    }
    for (const cadence of this.trainers.values()) {
      cadence.waiting.delete(pokemonId);
    }
    const current = this.ctMap.get(pokemonId);
    if (current !== undefined) {
      this.ctMap.set(pokemonId, current - actionCost);
    }
  }

  /** A fallen mon keeps its gauge while the weather or zone it set lasts, but its trainer moves on. */
  keepClockOf(pokemonId: string): void {
    this.fallen.add(pokemonId);
    for (const cadence of this.trainers.values()) {
      cadence.waiting.delete(pokemonId);
    }
  }

  onPokemonKO(pokemonId: string): void {
    this.ctMap.delete(pokemonId);
    this.fallen.delete(pokemonId);
    const trainer = this.trainers.get(pokemonId);
    if (trainer !== undefined) {
      trainer.active = false;
    }
    for (const cadence of this.trainers.values()) {
      cadence.waiting.delete(pokemonId);
    }
  }

  /**
   * Re-inject a revived mon into the scheduler (Vœu Soin / healing-wish, plan 147). It re-enters at
   * the start value so it takes its natural place in the cadence again. No-op if already scheduled.
   */
  onPokemonRevived(pokemonId: string): void {
    const trainer = this.trainers.get(pokemonId);
    if (trainer !== undefined) {
      trainer.active = true;
      trainer.waiting = this.liveMembers(trainer.team);
      return;
    }
    this.fallen.delete(pokemonId);
    if (!this.ctMap.has(pokemonId)) {
      this.ctMap.set(pokemonId, CT_START);
    }
    // Son dresseur l'attend de nouveau avant de rejouer.
    for (const cadence of this.trainers.values()) {
      if (cadence.team.has(pokemonId)) {
        cadence.waiting.add(pokemonId);
      }
    }
  }

  /**
   * Make `pokemonId` the immediate next actor (deterministic test setup): it crosses the threshold
   * while everyone else resets to the start value, so the natural cadence resumes afterwards.
   */
  forceActor(pokemonId: string): void {
    const trainer = this.trainers.get(pokemonId);
    if (trainer !== undefined) {
      trainer.waiting = new Set();
    }
    for (const id of this.ctMap.keys()) {
      this.ctMap.set(id, id === pokemonId ? CT_THRESHOLD : CT_START);
    }
  }

  /**
   * Après Vous (after-you, plan 155): make `pokemonId` the strictly-next actor **without** disturbing
   * anyone else's gauge (unlike `forceActor`, which resets everyone to `CT_START`). It is set both
   * above the current maximum AND above the action threshold, so the very next `getNextActorId`
   * returns it immediately — no ticking happens, so faster mons can't out-accumulate its head start.
   * Deterministic even on a tie, since no other mon can match `max + 1`. No-op if the mon is not
   * scheduled (e.g. KO'd).
   */
  promoteToImmediateNext(pokemonId: string): void {
    if (!this.ctMap.has(pokemonId)) {
      return;
    }
    let max = Number.NEGATIVE_INFINITY;
    for (const ct of this.ctMap.values()) {
      if (ct > max) {
        max = ct;
      }
    }
    this.ctMap.set(pokemonId, Math.max(CT_THRESHOLD, max + 1));
  }

  /**
   * À la Queue (quash): push `pokemonId` back just enough for every mon of `others` to act once
   * first. Only its own gauge moves, so the predicted timeline stays right.
   */
  demoteBehind(pokemonId: string, others: readonly string[]): void {
    const current = this.ctMap.get(pokemonId);
    if (current === undefined) {
      return;
    }
    let ticks = 0;
    for (const other of others) {
      const gauge = this.ctMap.get(other);
      const gain = this.getCtGain(other);
      if (gauge !== undefined && gain > 0) {
        ticks = Math.max(ticks, Math.ceil((CT_THRESHOLD - gauge) / gain));
      }
    }
    const lastSafeGauge = CT_THRESHOLD - 1 - ticks * this.getCtGain(pokemonId);
    this.ctMap.set(pokemonId, Math.min(current, lastSafeGauge));
  }

  getCtSnapshot(): Record<string, number> {
    return Object.fromEntries(this.ctMap);
  }

  private liveMembers(team: ReadonlySet<string>): Set<string> {
    return new Set([...team].filter((id) => this.ctMap.has(id) && !this.fallen.has(id)));
  }

  private tick(): void {
    for (const [id] of this.ctMap) {
      const gain = this.getCtGain(id);
      const current = this.ctMap.get(id) ?? 0;
      this.ctMap.set(id, current + gain);
    }
  }

  private findActorAboveThreshold(): string | null {
    let bestId: string | null = null;
    let bestCt = CT_THRESHOLD - 1;

    for (const [id, ct] of this.ctMap) {
      if (ct > bestCt || (ct === bestCt && bestId !== null && id < bestId)) {
        bestId = id;
        bestCt = ct;
      }
    }

    return bestId;
  }
}
