import {
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  AdventureItemId,
  type BattleState,
  createPrng,
  findWorldMapPath,
  levelForExperience,
  MAX_KNOWN_MOVES,
  movesLearnedBetween,
  PlayerId,
  type WorldMap,
  WorldMapGraph,
  WorldMapNodeKind,
  type WorldMapStep,
} from "@pokemon-tactic/core";
import {
  type AdventureRegionId,
  adventureSpecies,
  getPokemonName,
  itemEvolutionOf,
  type QuestGoal,
  type QuestStep,
} from "@pokemon-tactic/data";
import {
  type AdventureBattleOutcome,
  type AdventureEncounter,
  encounterTrainers,
  readAdventureOutcome,
} from "../../adventure/campaign/adventure-combat";
import {
  type AdventureSave,
  isPlayableMove,
  loadAdventureSave,
  maxHpOf,
  newAdventureSave,
  type OwnedPokemon,
  raiseInTeam,
} from "../../adventure/campaign/adventure-save";
import {
  hasFlag,
  requireAdventure,
  startAdventure,
  updateAdventure,
} from "../../adventure/campaign/adventure-store";
import {
  badgesElsewhere,
  currentBalance,
  foeLevel,
  risenEncounters,
} from "../../adventure/campaign/balance";
import { isMegaStone } from "../../adventure/campaign/mega-stones";
import type { DialogueLine } from "../../adventure/dialogue/dialogue-box";
import {
  AdventureDirector,
  type DirectorDialogue,
  trainersActionLabel,
} from "../../adventure/story/adventure-director";
import { AfterBattle } from "../../adventure/story/after-battle";
import { arriveAt, enterCombat, TRAVEL_UNLOCKS } from "../../adventure/story/journey";
import { challengerAt, mapCharacters } from "../../adventure/story/map-characters";
import { findTrainer, REGIONS, regionBadgeCount, regionOf } from "../../adventure/story/regions";
import { pokemonName } from "../../adventure/story/story-lines";
import { type StoryKey, story } from "../../adventure/story/story-text";
import {
  blockingTrainers,
  departureEvent,
  giftsAt,
  hasWildPokemon,
  legendAt,
  lockBetween,
  lockedNodes,
  nextQuestSteps,
  pendingRival,
  pendingTrainers,
  siteCleared,
  siteLock,
  sitesAt,
  snorlaxAt,
  visitDone,
  visitsAt,
} from "../../adventure/story/storyline";
import { battleNames, trainerGroups } from "../../adventure/story/trainer-groups";
import type { WorldMapActionItem } from "../../adventure/world-map/world-map-action-menu";
import { WorldMapTraveller } from "../../adventure/world-map/world-map-traveller";
import { playRobotBattle, type RobotBattle } from "./robot-battle";
import {
  hasSpareBall,
  healthOf,
  isFit,
  levelAfterLoss,
  moveToForget,
  nextPurchase,
  teamLevel,
  trainingNode,
  wantsRecruit,
  wantsSpecies,
} from "./robot-policy";
import {
  type CharacterRecord,
  type FightRecord,
  type GrowthRecord,
  goalLabel,
  neverGiven,
  newStage,
  type RunReport,
  type StageRecord,
} from "./robot-report";
import {
  NO_TRIAL,
  type RuleTrial,
  raiseStarter,
  trialEncounters,
  trialOutcome,
  underTrial,
} from "./rule-trial";

export interface RobotOptions {
  readonly region: AdventureRegionId;
  readonly starter: string;
  /** Badge ou drapeau où la partie s'arrête ; sans lui, elle va au bout de la trame et ramasse le reste. */
  readonly until?: string;
  /** Avec `until` : le but atteint, ramasser aussi ce qui reste sur la partie ouverte de la carte. */
  readonly sweep?: boolean;
  /** L'ordre des routes ouvertes ensemble (`QuestStep.route`) ; sans lui, celui que la région conseille. */
  readonly routes?: readonly string[];
  /** Une partie déjà commencée ; venue d'une autre région, le robot voyage d'abord jusqu'à `region`. */
  readonly save?: AdventureSave;
  /** À l'arrivée, seul le nouveau starter reste dans l'équipe ; les autres attendent au PC. */
  readonly freshTeam?: boolean;
  /** À l'arrivée, le nouveau starter prend la place du plus faible de l'ancienne équipe. */
  readonly withStarter?: boolean;
  /** Le joueur se bat sans jamais donner de soin. */
  readonly noPotions?: boolean;
  /** Combats d'entraînement après une défaite, au-delà desquels le robot retente quand même. */
  readonly trainingLimit?: number;
  /** Des règles à l'essai, absentes du jeu ; sans elles, celles du jeu. */
  readonly trial?: RuleTrial;
  readonly seed: number;
  /** Au-delà, la partie s'arrête et le rapport le dit. */
  readonly maxBattles: number;
  readonly log: (line: string) => void;
}

/** Défaites contre le même adversaire avant de déclarer la partie bloquée. */
const MAX_LOSSES_PER_FOE = 12;
/** Un personnage de la carte se voit venir de là. */
const NEARBY_STEPS = 3;
/** Pas de suite sans combat ni rien de neuf dans la partie, trajets non compris. */
const MAX_IDLE_STEPS = 20;
/** Passages au même lieu, une fois la trame finie, avant de le laisser. */
const MAX_VISITS = 8;
/** Tours de boucle d'événements laissés à une scène pour finir. */
const MAX_SCENE_TICKS = 5000;
/** Recherches de renforts par étape : l'équipe se remplit sans y passer la partie. */
const MAX_RECRUIT_SEARCHES = 6;
/** Un pas de temps qui fait toujours atteindre le nœud suivant. */
const ONE_HOP_SECONDS = 1e6;

/** La partie ne peut plus avancer : le motif va au rapport. */
class RobotStop extends Error {}

/** Le jeu lance ses scènes sans les attendre : leur erreur est gardée pour le joueur simulé. */
class WatchedDirector extends AdventureDirector {
  failure: { readonly error: unknown } | null = null;

  protected override async scene(play: () => Promise<void>): Promise<void> {
    try {
      await super.scene(play);
    } catch (error) {
      this.failure ??= { error };
    }
  }
}

/**
 * Le joueur simulé de l'Aventure (plan 315). Il ne touche la partie que par ce que l'écran de carte
 * appelle : le directeur, ses actions de lieu, les trajets et leurs verrous, l'après-combat. Il ne
 * décide que des choix du joueur (`robot-policy.ts`).
 */
export class AdventureRobot {
  private graph: WorldMapGraph;
  private readonly director: WatchedDirector;
  private readonly report: RunReport;
  private readonly random: () => number;
  /** Objets vus en boutique ou au fond du sac. */
  private readonly offered = new Set<string>();
  private readonly lossesByFoe = new Map<string, number>();
  private map: WorldMap;
  private readonly options: RobotOptions;
  private readonly trial: RuleTrial;
  private pendingFight: AdventureEncounter | null = null;
  private lastLines: string[] = [];
  /** Là où chaque personnage de la carte a déjà été vu de près, pour ne le compter qu'une fois. */
  private readonly seenAt = new Map<string, string>();
  private stageKey = "";
  private targetLevel = 0;
  private trainingLeft = Number.POSITIVE_INFINITY;
  private recruitSearches = 0;
  private training = false;
  /** Le jeu a demandé d'ouvrir la carte d'une autre région. */
  private arriving = false;
  /** Le personnage de la carte que Red vient d'aborder. */
  private challenged: CharacterRecord | null = null;

  constructor(map: WorldMap, options: RobotOptions) {
    this.map = map;
    this.options = options;
    this.trial = options.trial ?? NO_TRIAL;
    this.graph = new WorldMapGraph(map);
    this.random = createPrng(options.seed * 7919 + 1);
    this.report = {
      region: REGIONS[options.region],
      ...(options.until === undefined ? {} : { until: options.until }),
      starter: options.starter,
      seed: options.seed,
      stages: [newStage("Labo")],
      fights: [],
      finished: false,
      stop: null,
      findings: new Map(),
      characters: new Map(),
      missing: [],
      team: "",
      battles: 0,
    };
    this.director = new WatchedDirector({
      dialogue: this.dialogue,
      evolve: async () => () => undefined,
      alert: async () => undefined,
      fight: (encounter) => {
        this.pendingFight = encounter;
      },
      openRegion: () => {
        this.arriving = true;
      },
    });
  }

  /** Joue la partie du début à la fin de la trame, puis ramasse ce qui reste sur la carte. */
  async play(): Promise<RunReport> {
    try {
      if (this.options.save === undefined) {
        const save = newAdventureSave("Red", this.options.region);
        // La date de création sert de graine aux sauvages visibles.
        save.createdAt = new Date(this.options.seed * 1000).toISOString();
        startAdventure(save);
      } else {
        startAdventure(this.options.save);
        if (this.options.save.region !== this.options.region) {
          await this.changeRegion();
        }
      }
      this.director.start();
      await this.settle();
      if (this.options.freshTeam === true) {
        this.keepOnlyStarter();
      } else if (this.options.withStarter === true) {
        this.fieldStarter();
      }
      if (!hasFlag(requireAdventure(), REGIONS[this.options.region].story.intro.doneFlag)) {
        throw new RobotStop("l'introduction ne se termine pas");
      }
      await this.repeat(() => this.step());
      this.report.finished = true;
      if (this.options.until === undefined || this.options.sweep === true) {
        await this.sweep();
      }
    } catch (error) {
      this.report.stop =
        error instanceof RobotStop
          ? error.message
          : `erreur : ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`;
    }
    this.closeReport();
    return this.report;
  }

  /** Rejoint le Plateau Indigo, demande à partir et ouvre la carte de l'autre région. */
  private async changeRegion(): Promise<void> {
    const { region } = this.options;
    const from = regionOf(requireAdventure());
    this.openMap(await from.loadWorldMap());
    await this.repeat(async () => {
      if (requireAdventure().position === from.story.gateway) {
        return false;
      }
      if (isFit(requireAdventure())) {
        await this.travel(from.story.gateway);
      } else {
        await this.heal();
      }
      return true;
    });
    await this.act("menu.travel", { region: story(REGIONS[region].name) });
    if (!this.arriving || requireAdventure().region !== region) {
      throw new RobotStop(`le voyage vers ${region} n'aboutit pas`);
    }
    this.arriving = false;
    this.reload();
    this.openMap(await REGIONS[region].loadWorldMap());
  }

  private openMap(map: WorldMap): void {
    this.map = map;
    this.graph = new WorldMapGraph(map);
  }

  /** Le nouveau starter en tête, puis tous les autres au PC, comme le panneau d'équipe le permet. */
  private keepOnlyStarter(): void {
    updateAdventure((draft) => {
      const starter = lastReceived(draft);
      raiseStarter(this.trial, draft, starter);
      const owned = [...draft.team, ...draft.box];
      draft.team = [starter];
      draft.box = owned.filter((pokemon) => pokemon !== starter);
    });
  }

  /** Le nouveau starter sort du PC ; le plus faible de l'équipe pleine y prend sa place. */
  private fieldStarter(): void {
    updateAdventure((draft) => {
      const starter = lastReceived(draft);
      raiseStarter(this.trial, draft, starter);
      if (draft.team.includes(starter)) {
        return;
      }
      const weakest = [...draft.team].sort((a, b) => a.level - b.level)[0];
      draft.team = [...draft.team.filter((pokemon) => pokemon !== weakest), starter];
      draft.box = draft.box.filter((pokemon) => pokemon !== starter);
      if (weakest !== undefined) {
        draft.box.push(weakest);
      }
    });
  }

  /** Enchaîne les pas jusqu'au dernier ; s'arrête si plus rien ne bouge, où que Red se promène. */
  private async repeat(step: () => Promise<boolean>): Promise<void> {
    const progress = () =>
      `${this.report.battles} ${JSON.stringify({ ...requireAdventure(), position: "" })}`;
    let before = progress();
    let idleSteps = 0;
    while (await step()) {
      this.reload();
      const after = progress();
      idleSteps = after === before ? idleSteps + 1 : 0;
      before = after;
      if (idleSteps >= MAX_IDLE_STEPS) {
        throw new RobotStop(
          `« ${this.stage.label} » n'avance plus à ${requireAdventure().position} ; dernier texte : ${this.lastLines.join(" / ")}`,
        );
      }
    }
  }

  private closeReport(): void {
    const save = requireAdventure();
    this.closeStage(save);
    this.report.team = save.team
      .map((pokemon) => `${getPokemonName(pokemon.species, "fr")} ${pokemon.level}`)
      .join(", ");
    if (this.report.finished && this.options.until === undefined) {
      this.report.missing = neverGiven(save, this.offered);
      const locked = lockedNodes(save, this.map.edges);
      if (locked.size > 0) {
        this.note(`lieux encore fermés à la fin : ${[...locked].join(", ")}`);
      }
    }
  }

  private get stage(): StageRecord {
    const stage = this.report.stages.at(-1);
    if (stage === undefined) {
      throw new Error("no stage");
    }
    return stage;
  }

  private closeStage(save: AdventureSave): void {
    this.stage.levels = save.team.map((pokemon) => pokemon.level);
    this.stage.money = save.money;
  }

  private note(text: string): void {
    this.report.findings.set(text, (this.report.findings.get(text) ?? 0) + 1);
  }

  /** Un pas de la partie : se préparer, s'entraîner ou avancer. Faux une fois la trame finie. */
  private async step(): Promise<boolean> {
    const save = requireAdventure();
    const target = this.chosenStep(save);
    const { until } = this.options;
    const reached = until !== undefined && (save.badges.includes(until) || hasFlag(save, until));
    if (target === null || reached) {
      return false;
    }
    this.followStage(save, target.goal);
    if (!isFit(save)) {
      await this.heal();
      return true;
    }
    await this.useTown();
    if (this.wantsTraining(save)) {
      await this.train();
      return true;
    }
    this.targetLevel = 0;
    if (await this.recruit()) {
      return true;
    }
    if (this.worthFighting(save.position)) {
      await this.challenge(save.position);
      return true;
    }
    await this.advance(target.nodeId);
    return true;
  }

  /** L'étape que le robot joue : parmi les routes ouvertes, la première de `routes`, sinon celle que la région conseille. */
  private chosenStep(save: AdventureSave): QuestStep | null {
    const open = nextQuestSteps(save);
    const wanted = this.options.routes?.flatMap((route) =>
      open.filter((step) => step.route === route),
    );
    return wanted?.[0] ?? open[0] ?? null;
  }

  private wantsTraining({ team }: AdventureSave): boolean {
    return teamLevel(team) < this.targetLevel && this.trainingLeft > 0;
  }

  private followStage(save: AdventureSave, goal: QuestGoal): void {
    const key = JSON.stringify(goal);
    if (key === this.stageKey) {
      return;
    }
    if (this.stageKey !== "") {
      this.options.log(`  ${this.stage.label} : fait, ${this.report.battles} combats`);
    }
    this.closeStage(save);
    this.report.stages.push(newStage(goalLabel(this.report.region, goal)));
    this.stageKey = key;
    this.recruitSearches = 0;
  }

  /** Va au lieu de la prochaine étape et fait l'action marquée d'un « ! ». */
  private async advance(target: string): Promise<void> {
    if (requireAdventure().position === target) {
      await this.playQuest(target);
    } else {
      await this.travel(target);
    }
  }

  private async playQuest(nodeId: string): Promise<void> {
    if (await this.challenge(nodeId)) {
      return;
    }
    const quest = this.actionsHere().find((action) => action.quest === true);
    if (quest?.run === undefined) {
      throw new RobotStop(`aucune action de trame à ${nodeId} pour « ${this.stage.label} »`);
    }
    await this.perform(quest.run);
  }

  /** Défie celui qui s'est posé là, sinon le premier groupe de dresseurs du lieu ; faux s'il n'y a personne. */
  private async challenge(nodeId: string): Promise<boolean> {
    const save = requireAdventure();
    const character = challengerAt(save, nodeId);
    this.challenged = character === null ? null : this.recordOf(character.id);
    if (character?.kind === "legend") {
      return this.act("legend.action", { pokemon: pokemonName(character.foe.species) });
    }
    const [group] = trainerGroups(save, character?.trainers ?? pendingTrainers(save, nodeId));
    return group !== undefined && this.actLabelled(trainersActionLabel("menu.challenge", group));
  }

  /**
   * Quelqu'un en balade se prend si l'équipe est en forme. Là où les dresseurs attendent qu'on les défie, le robot prend
   * ceux qui valent son équipe et laisse les autres. Quand une règle à l'essai les relève tous, il les prend tous, comme
   * ceux qui barrent la route ailleurs.
   */
  private worthFighting(nodeId: string): boolean {
    const save = requireAdventure();
    const character = challengerAt(save, nodeId);
    if (character !== null) {
      // Le légendaire en balade ne l'attendra pas : coincé en chemin, il arrête le trajet.
      return character.kind !== "legend" && isFit(save);
    }
    if (regionOf(save).story.trainersOnRequest !== true) {
      return false;
    }
    const [group = []] = trainerGroups(save, pendingTrainers(save, nodeId));
    if (currentBalance().climb !== undefined && badgesElsewhere(save) > 0) {
      return group.length > 0;
    }
    const highest = Math.max(0, ...group.flatMap(({ team }) => team.map(({ level }) => level)));
    return foeLevel(save, highest) >= teamLevel(save.team);
  }

  private actionsHere(openShop: (items: readonly AdventureItemId[]) => void = () => undefined) {
    const node = this.graph.node(requireAdventure().position);
    return this.director.actionsAt(node, openShop);
  }

  /** Fait l'action de ce nom là où Red se tient ; faux si le lieu ne la propose pas. */
  private act(label: StoryKey, params: Record<string, string> = {}): Promise<boolean> {
    return this.actLabelled(story(label, params));
  }

  private async actLabelled(text: string): Promise<boolean> {
    const action: WorldMapActionItem | undefined = this.actionsHere().find(
      (entry) => entry.label === text,
    );
    if (action?.run === undefined) {
      return false;
    }
    await this.perform(action.run);
    return true;
  }

  private async perform(run: () => void): Promise<void> {
    this.lastLines = [];
    run();
    await this.settle();
  }

  /** Attend la fin de la scène, et joue les combats qu'elle lance. */
  private async settle(): Promise<void> {
    for (;;) {
      let ticks = 0;
      do {
        if (ticks++ >= MAX_SCENE_TICKS) {
          throw new RobotStop(`une scène ne finit pas ; dernier texte : ${this.lastLines.at(-1)}`);
        }
        await new Promise((resolve) => setImmediate(resolve));
      } while (this.director.busy);
      if (this.director.failure !== null) {
        throw this.director.failure.error;
      }
      const encounter = this.pendingFight;
      if (encounter === null) {
        return;
      }
      this.pendingFight = null;
      await this.fight(encounter);
    }
  }

  private async fight(encounter: AdventureEncounter): Promise<void> {
    if (this.report.battles >= this.options.maxBattles) {
      throw new RobotStop(`limite de ${this.options.maxBattles} combats atteinte`);
    }
    this.report.battles++;
    const before = requireAdventure();
    const { mapUrl, setup: game } = enterCombat(encounter, this.graph);
    const setup = underTrial(this.trial, before, game);
    const unique = encounter.kind === "wild" && encounter.onceFlag !== undefined;
    const battle = await playRobotBattle({
      mapUrl,
      setup,
      seed: Math.floor(this.random() * 2 ** 31),
      wants: (species) => unique || wantsSpecies(before, species),
      heals: this.options.noPotions !== true && (encounter.kind === "trainer" || unique),
    });
    const foe =
      encounter.kind === "trainer"
        ? battleNames(encounterTrainers(encounter)).join(" + ")
        : encounter.foes.map((entry) => pokemonName(entry.species)).join(" + ");
    for (const refusal of battle.refused) {
      this.note(`action refusée à l'IA : ${refusal}`);
    }
    if (battle.stalled) {
      this.note(`combat sans fin contre ${foe} (${battle.turns} tours), quitté`);
      this.options.log(`    sans fin contre ${foe} : ${standingUnits(battle.state)}`);
    }
    if (!battle.stalled && !battle.ended) {
      this.note(`combat fini sans BattleEnded contre ${foe}`);
    }
    const outcome = trialOutcome(
      this.trial,
      before,
      { played: setup, game },
      readAdventureOutcome(battle.state, battle.context),
    );
    const afterBattle = new AfterBattle({
      dialogue: this.dialogue,
      readOutcome: () => outcome,
      leave: (result) => this.director.playReturn(result),
    });
    if (encounter.kind === "trainer") {
      this.logLeader(encounter.trainerIds, foeLevelsOf(battle.state), before, outcome.won);
    }
    const record = this.recordFight(encounter, before, battle, outcome);
    this.countBattle(encounter, foe, battle, outcome);
    const team = structuredClone(before.team);
    await afterBattle.end(() => undefined);
    record.growth = growthSince(team, requireAdventure());
    await afterBattle.leave();
    this.checkSave(requireAdventure());
  }

  /** Les niveaux des deux camps à chaque Champion et membre de la Ligue : de quoi juger l'équilibre. */
  private logLeader(
    trainerIds: readonly string[],
    foeLevels: readonly number[],
    before: AdventureSave,
    won: boolean,
  ): void {
    const [leader] = trainerIds.map(findTrainer);
    if (leader === undefined || leader.kind === "route" || leader.kind === "rocket") {
      return;
    }
    const levels = before.team.map(({ level }) => level).join(", ");
    this.options.log(
      `    ${leader.name} (${foeLevels.join(", ")}) contre ${levels} : ${won ? "gagné" : "perdu"}`,
    );
  }

  private recordFight(
    encounter: AdventureEncounter,
    before: AdventureSave,
    battle: RobotBattle,
    outcome: AdventureBattleOutcome,
  ): FightRecord {
    const potions = Object.values(AdventureItemId)
      .filter((id) => ADVENTURE_ITEMS[id].effect.kind === AdventureItemEffectKind.Heal)
      .reduce((sum, id) => sum + (before.bag[id] ?? 0) - (outcome.bag[id] ?? 0), 0);
    const fielded = new Set(Object.values(battle.context.playerUids));
    const record: FightRecord = {
      nodeId: encounter.nodeId,
      kind: this.training ? "training" : encounter.kind,
      foes:
        encounter.kind === "trainer"
          ? encounter.trainerIds
          : encounter.foes.map(({ species }) => species),
      badges: regionBadgeCount(before),
      foeLevels: foeLevelsOf(battle.state),
      teamLevels: before.team.map(({ level }) => level),
      members: before.team.map(({ uid, currentHp }) => ({
        uid,
        fielded: fielded.has(uid),
        standing: (outcome.playerHp[uid] ?? currentHp) > 0,
      })),
      health: healthOf(before.team),
      won: outcome.won,
      stalled: battle.stalled,
      turns: battle.turns,
      potions,
      ignoredOrders: battle.ignoredOrders,
      growth: [],
    };
    this.report.fights.push(record);
    return record;
  }

  private countBattle(
    encounter: AdventureEncounter,
    foe: string,
    battle: RobotBattle,
    outcome: AdventureBattleOutcome,
  ): void {
    const stage = this.stage;
    if (encounter.kind === "trainer") {
      stage.trainerBattles++;
    } else if (this.training) {
      stage.trainingBattles++;
      this.trainingLeft--;
    } else {
      stage.wildBattles++;
    }
    if (this.challenged !== null && encounter.kind === "trainer") {
      this.challenged.battles++;
      this.challenged.losses += outcome.won ? 0 : 1;
    }
    this.challenged = null;
    stage.captures += outcome.captured.length;
    stage.ignoredOrders += battle.ignoredOrders;
    for (const mega of battle.megas) {
      stage.megas[mega] = (stage.megas[mega] ?? 0) + 1;
    }
    stage.longestBattle = Math.max(stage.longestBattle, battle.turns);
    if (outcome.won || outcome.fled) {
      return;
    }
    stage.losses[foe] = (stage.losses[foe] ?? 0) + 1;
    if (encounter.kind === "wild") {
      return;
    }
    // Le rival en balade porte son propre id : ses défaites ne comptent pas pour son combat de la trame.
    const [{ id: opponent } = { id: "" }] = encounterTrainers(encounter);
    const losses = (this.lossesByFoe.get(opponent) ?? 0) + 1;
    this.lossesByFoe.set(opponent, losses);
    this.options.log(`    défaite ${losses} contre ${foe}`);
    if (losses >= MAX_LOSSES_PER_FOE) {
      throw new RobotStop(`${losses} défaites contre ${foe}`);
    }
    this.trainingLeft = this.options.trainingLimit ?? Number.POSITIVE_INFINITY;
    this.targetLevel = levelAfterLoss(
      teamLevel(requireAdventure().team),
      Math.max(...foeLevelsOf(battle.state)),
    );
  }

  /** Écrit, relit et rouvre la partie comme un joueur qui ferme l'onglet. */
  private reload(): void {
    const before = JSON.stringify(requireAdventure());
    const loaded = loadAdventureSave();
    if (loaded === null) {
      throw new RobotStop("la sauvegarde écrite ne se relit pas");
    }
    if (canonical(loaded) !== canonical(JSON.parse(before))) {
      this.note("la sauvegarde relue diffère de la partie en cours");
    }
    startAdventure(loaded);
  }

  private checkSave(save: AdventureSave): void {
    for (const [item, count] of Object.entries(save.bag)) {
      if (count > 0) {
        this.offered.add(item);
      }
      if (!Number.isInteger(count) || count < 0) {
        this.note(`compte d'objet impossible : ${item} ${count}`);
      }
    }
    if (!Number.isInteger(save.money) || save.money < 0) {
      this.note(`argent impossible : ${save.money}`);
    }
    for (const pokemon of [...save.team, ...save.box]) {
      const name = pokemonName(pokemon.species);
      const level = levelForExperience(
        adventureSpecies(pokemon.species).growthRate,
        pokemon.experience,
      );
      if (!(pokemon.currentHp >= 0 && pokemon.currentHp <= maxHpOf(pokemon))) {
        this.note(`PV impossibles : ${name} ${pokemon.currentHp}/${maxHpOf(pokemon)}`);
      }
      if (level !== pokemon.level) {
        this.note(`niveau et expérience en désaccord : ${name}`);
      }
      if (pokemon.moveIds.length === 0 || pokemon.moveIds.length > MAX_KNOWN_MOVES) {
        this.note(`${pokemon.moveIds.length} capacités : ${name}`);
      }
    }
  }

  // --- Se déplacer ---

  private lockedNow(): Set<string> {
    return lockedNodes(requireAdventure(), this.map.edges);
  }

  /** Va vers `target` ; un évènement peut l'arrêter en route, le pas suivant reprend. */
  private async travel(target: string): Promise<void> {
    const save = requireAdventure();
    if (this.lockedNow().has(target)) {
      await this.openTheWay(target);
      return;
    }
    const isOpen = (from: string, to: string): boolean => lockBetween(save, from, to) === null;
    await this.walk(
      findWorldMapPath(this.graph, save.position, target, TRAVEL_UNLOCKS, isOpen) ?? [],
    );
  }

  private async walk(path: readonly WorldMapStep[]): Promise<void> {
    const save = requireAdventure();
    const first = path[0];
    if (first === undefined) {
      return;
    }
    const departure = departureEvent(save, save.position, first.to);
    if (departure !== null) {
      await this.perform(() => this.director.play(departure, save.position));
      return;
    }
    this.lastLines = [];
    const traveller = new WorldMapTraveller(this.graph, save.position);
    traveller.arrivalGuard = (node, next) => {
      const event = arriveAt(this.graph, {
        node,
        next,
        destination: traveller.destination,
        actionChosen: false,
      });
      this.watchCharacters(node);
      if (event === null) {
        return false;
      }
      this.challenged = event.kind === "character" ? this.recordOf(event.character.id) : null;
      this.director.play(event, node);
      return true;
    };
    const stop = path.findIndex(({ to }) => this.worthFighting(to));
    traveller.follow(stop < 0 ? path : path.slice(0, stop + 1));
    while (traveller.moving) {
      traveller.update(ONE_HOP_SECONDS);
    }
    await this.settle();
  }

  private recordOf(id: string): CharacterRecord {
    const known = this.report.characters.get(id) ?? { near: 0, met: 0, battles: 0, losses: 0 };
    this.report.characters.set(id, known);
    return known;
  }

  private watchCharacters(node: string): void {
    const save = requireAdventure();
    for (const { id, node: place } of mapCharacters(save)) {
      const path = findWorldMapPath(this.graph, node, place, TRAVEL_UNLOCKS);
      if (challengerAt(save, place) === null || path === null || path.length > NEARBY_STEPS) {
        continue;
      }
      const record = this.recordOf(id);
      if (this.seenAt.get(id) !== place) {
        record.near++;
        this.seenAt.set(id, place);
      }
      if (node === place) {
        record.met++;
      }
    }
  }

  /** Le lieu est fermé : réveiller un Ronflex à portée, sinon la trame est bloquée. */
  private async openTheWay(target: string): Promise<void> {
    const save = requireAdventure();
    const locked = this.lockedNow();
    const sleeper = this.map.nodes.find(
      (node) => !locked.has(node.id) && snorlaxAt(save, node.id) !== null,
    );
    if (sleeper === undefined) {
      const path = findWorldMapPath(this.graph, save.position, target, TRAVEL_UNLOCKS) ?? [];
      const reason = firstLock(save, save.position, path);
      throw new RobotStop(
        `${target} reste fermé pour « ${this.stage.label} » : ${reason === null ? "aucun chemin" : story(reason)}`,
      );
    }
    if (save.position === sleeper.id) {
      await this.act("snorlax.action");
    } else {
      await this.travel(sleeper.id);
    }
  }

  /**
   * Chaque lieu atteint sans passer un verrou, par son plus court chemin en nombre d'étapes ; `quiet` :
   * sans croiser un dresseur ni le rival en route.
   */
  private openPaths(save: AdventureSave, quiet = false): Map<string, WorldMapStep[]> {
    const paths = new Map<string, WorldMapStep[]>([[save.position, []]]);
    const queue = [save.position];
    for (let from = queue.shift(); from !== undefined; from = queue.shift()) {
      for (const step of this.graph.neighbours(from)) {
        if (
          !paths.has(step.to) &&
          lockBetween(save, from, step.to) === null &&
          !(quiet && someoneWaitsAt(save, step.to))
        ) {
          paths.set(step.to, [...(paths.get(from) ?? []), step]);
          queue.push(step.to);
        }
      }
    }
    return paths;
  }

  // --- Se préparer ---

  /** Va à la ville la plus proche, de préférence sans croiser personne, ou s'y soigne si Red y est déjà. */
  private async heal(): Promise<void> {
    const save = requireAdventure();
    const here = this.graph.node(save.position);
    if (here.kind !== WorldMapNodeKind.Town) {
      const wayToTown = (quiet: boolean) =>
        [...this.openPaths(save, quiet)]
          .filter(([node]) => this.graph.node(node).kind === WorldMapNodeKind.Town)
          .map(([, path]) => path)
          .sort((a, b) => a.length - b.length)[0];
      const path = wayToTown(true) ?? wayToTown(false);
      if (path === undefined) {
        throw new RobotStop(`aucune ville à portée depuis ${save.position}`);
      }
      await this.walk(path);
      return;
    }
    const healed = (await this.act("menu.center")) || (await this.act("menu.home"));
    if (!healed || !isFit(requireAdventure())) {
      throw new RobotStop(`l'équipe ne se soigne pas à ${here.id}`);
    }
  }

  /** Une ville : soins, achats, objets d'évolution, dons, Méga-Gemmes, et les plus forts en tête d'équipe. */
  private async useTown(): Promise<void> {
    const node = this.graph.node(requireAdventure().position);
    if (node.kind === WorldMapNodeKind.Town) {
      if (requireAdventure().team.some((pokemon) => pokemon.currentHp < maxHpOf(pokemon))) {
        await this.heal();
      }
      if (!visitsAt(requireAdventure(), node.id).some(({ label }) => label === "menu.shop")) {
        await this.shop();
      }
    }
    for (const gift of giftsAt(requireAdventure(), node.id)) {
      await this.act(gift.label);
    }
    for (const visit of openVisits(requireAdventure(), node.id)) {
      if (visit.gives.keyItems?.some(isMegaStone) === true) {
        await this.act(visit.label);
      }
    }
    updateAdventure((draft) => {
      for (let end = draft.team.length - 1; end > 0; end--) {
        for (let index = end; index > 0; index--) {
          if ((draft.team[index]?.level ?? 0) > (draft.team[index - 1]?.level ?? 0)) {
            raiseInTeam(draft, index);
          }
        }
      }
    });
  }

  private async shop(): Promise<void> {
    let stock: readonly AdventureItemId[] = [];
    const label = story("menu.shop");
    this.actionsHere((items) => {
      stock = items;
    })
      .find((action) => action.label === label)
      ?.run?.();
    for (const item of stock) {
      this.offered.add(item);
    }
    const evolver = (itemId: AdventureItemId) =>
      requireAdventure().team.find((pokemon) => itemEvolutionOf(pokemon, itemId));
    for (;;) {
      const item = nextPurchase(requireAdventure(), stock, (id) => evolver(id) !== undefined);
      if (item === null) {
        return;
      }
      const owned = requireAdventure().bag[item] ?? 0;
      this.director.buy(item);
      if ((requireAdventure().bag[item] ?? 0) !== owned + 1) {
        this.note(`achat sans effet : ${item}`);
        return;
      }
      const pokemon = evolver(item);
      if (pokemon !== undefined) {
        const before = pokemon.species;
        await this.perform(() => this.director.useEvolutionItem(pokemon.uid, item));
        const unchanged = requireAdventure().team.some(
          ({ uid, species }) => uid === pokemon.uid && species === before,
        );
        if (unchanged) {
          this.note(`évolution sans effet : ${item} sur ${before}`);
          return;
        }
      }
    }
  }

  /** Un combat sauvage au meilleur endroit atteint sans croiser un dresseur. */
  private async train(): Promise<void> {
    const save = requireAdventure();
    const candidates = [...this.openPaths(save)]
      .filter(
        ([node, path]) =>
          hasWildPokemon(save, node) &&
          legendAt(save, node) === null &&
          path.every((step) => blockingTrainers(save, step.to).length === 0),
      )
      .map(([node, path]) => ({ node, distance: path.length }));
    const encounters = trialEncounters(this.trial, save, risenEncounters(save));
    const node = trainingNode(encounters, candidates, teamLevel(save.team));
    if (node === null) {
      // Rien d'ouvert, comme à Renouet avant le Pokédex : la trame d'abord.
      this.targetLevel = 0;
      return;
    }
    if (save.position !== node) {
      await this.travel(node);
      return;
    }
    this.training = true;
    const searched = await this.act("menu.search");
    this.training = false;
    if (!searched) {
      throw new RobotStop(`aucun sauvage à chercher à ${node}`);
    }
  }

  /** Cherche un renfort là où il se trouve, quelques fois par étape. */
  private async recruit(): Promise<boolean> {
    const save = requireAdventure();
    if (
      !wantsRecruit(save) ||
      !hasSpareBall(save) ||
      this.recruitSearches >= MAX_RECRUIT_SEARCHES ||
      !hasWildPokemon(save, save.position)
    ) {
      return false;
    }
    this.recruitSearches++;
    return this.act("menu.search");
  }

  // --- Après la trame ---

  /** Passe partout où il reste un dresseur, un don ou un légendaire. */
  private async sweep(): Promise<void> {
    this.closeStage(requireAdventure());
    this.report.stages.push(newStage("Après la trame"));
    this.targetLevel = 0;
    const visits = new Map<string, number>();
    await this.repeat(async () => {
      const save = requireAdventure();
      if (!isFit(save)) {
        await this.heal();
        return true;
      }
      await this.useTown();
      if (this.wantsTraining(save)) {
        await this.train();
        return true;
      }
      this.targetLevel = 0;
      const place = [...this.openPaths(save)]
        .filter(
          ([node]) =>
            (visits.get(node) ?? 0) < MAX_VISITS &&
            (pendingTrainers(save, node).length > 0 ||
              // Un rival laissé sur place ne se réveille qu'à l'arrivée.
              (node !== save.position && pendingRival(save, node) !== null) ||
              openSites(save, node).length > 0 ||
              giftsAt(save, node).length > 0 ||
              openVisits(save, node).length > 0 ||
              legendAt(save, node) !== null),
        )
        .sort(([, a], [, b]) => a.length - b.length)[0]?.[0];
      if (place === undefined) {
        return false;
      }
      if (save.position !== place) {
        await this.travel(place);
        return true;
      }
      visits.set(place, (visits.get(place) ?? 0) + 1);
      const [site] = openSites(save, place);
      if (site !== undefined) {
        await this.act(site.label);
        return true;
      }
      const legend = legendAt(save, place);
      const [visit] = openVisits(save, place);
      if (pendingTrainers(save, place).length === 0 && visit !== undefined) {
        await this.act(visit.label);
        return true;
      }
      if (!(await this.challenge(place)) && legend !== null) {
        await this.act("legend.action", { pokemon: pokemonName(legend.species) });
      }
      return true;
    });
  }

  // --- Répondre aux dialogues ---

  private readonly dialogue: DirectorDialogue = {
    say: async (line) => this.hear(line),
    sayAll: async (lines) => {
      for (const line of lines) {
        this.hear(line);
      }
    },
    ask: async (line, fallback) => {
      this.hear(line);
      return fallback;
    },
    choose: async (line, options) => {
      this.hear(line);
      return this.answer(options);
    },
    chooseCard: async (line, cards) => {
      this.hear(line);
      const own = cards.findIndex((card) => card.label === pokemonName(this.options.starter));
      return Math.max(0, own);
    },
    close: () => undefined,
  };

  private hear(line: DialogueLine): void {
    this.lastLines = [...this.lastLines.slice(-2), line.text];
    if (line.text.trim() === "" || /\{\w+\}/.test(line.text)) {
      this.note(`texte vide ou incomplet : « ${line.text} »`);
    }
  }

  private answer(options: readonly string[]): number {
    const save = requireAdventure();
    if (options.at(-1) === story("outcome.dontLearn")) {
      const pending = save.pendingMoves[0];
      const pokemon = [...save.team, ...save.box].find((entry) => entry.uid === pending?.uid);
      if (pending === undefined || pokemon === undefined) {
        throw new RobotStop("une capacité est proposée sans Pokémon pour l'apprendre");
      }
      return (
        moveToForget(pokemon.species, pokemon.moveIds, pending.moveId) ?? pokemon.moveIds.length
      );
    }
    if (options[0] === story("travel.go")) {
      return 0;
    }
    const isFight = (
      ["site.fight", "site.fightGroup", "trial.continue", "wild.fight"] as const
    ).some((key) => options[0] === story(key));
    if (isFight) {
      return isFit(save) ? 0 : 1;
    }
    this.note(`choix inconnu du robot : ${options.join(" / ")}`);
    return 0;
  }
}

/** Le dernier Pokémon reçu, donc le starter juste après l'intro : son `uid` est le plus haut. */
function lastReceived(save: AdventureSave): OwnedPokemon {
  const found = [...save.team, ...save.box].find(({ uid }) => uid === `mon-${save.nextUid - 1}`);
  if (found === undefined) {
    throw new RobotStop("le nouveau starter n'est ni dans l'équipe ni au PC");
  }
  return found;
}

/** Ce qui a changé depuis `team`, l'équipe d'avant le combat. */
function growthSince(team: readonly OwnedPokemon[], save: AdventureSave): GrowthRecord[] {
  return team.flatMap((from) => {
    const to = save.team.find(({ uid }) => uid === from.uid);
    if (to === undefined || (to.level === from.level && to.species === from.species)) {
      return [];
    }
    const { learnset } = adventureSpecies(from.species);
    return [
      {
        uid: from.uid,
        from: { species: from.species, level: from.level },
        to: { species: to.species, level: to.level },
        offered: movesLearnedBetween(learnset, from.level, to.level, isPlayableMove).filter(
          (moveId) => !from.moveIds.includes(moveId),
        ),
      },
    ];
  });
}

function foeLevelsOf(state: BattleState): number[] {
  return [...state.pokemon.values()]
    .filter(({ playerId, isTrainer }) => playerId === PlayerId.Player2 && isTrainer !== true)
    .map(({ level }) => level);
}

/** Qui reste debout dans un combat qui ne finit pas, pour comprendre ce qui tourne en rond. */
function standingUnits(state: BattleState): string {
  return [...state.pokemon.values()]
    .filter((pokemon) => pokemon.currentHp > 0)
    .map(
      ({ id, level, currentHp, maxHp, moveIds, statusEffects, position }) =>
        `${id} N.${level} ${currentHp}/${maxHp} (${position.x},${position.y}) [${moveIds.join(" ")}] ${statusEffects.map((status) => status.type).join(" ")}`,
    )
    .join(" | ");
}

function someoneWaitsAt(save: AdventureSave, nodeId: string): boolean {
  return pendingTrainers(save, nodeId).length > 0 || pendingRival(save, nodeId) !== null;
}

/** Les lieux à étapes ouverts de ce nœud, pas encore vidés. */
function openSites(save: AdventureSave, nodeId: string) {
  return sitesAt(save, nodeId).filter(
    (site) => !siteCleared(save, site) && siteLock(save, site) === null,
  );
}

/** Les visites de ce nœud pas encore faites, celles hors de la trame comprises. */
function openVisits(save: AdventureSave, nodeId: string) {
  return visitsAt(save, nodeId).filter((visit) => !visitDone(save, visit));
}

/** Le premier verrou de la trame sur ce trajet, ou `null`. */
function firstLock(save: AdventureSave, from: string, path: readonly WorldMapStep[]) {
  let node = from;
  for (const step of path) {
    const lock = lockBetween(save, node, step.to);
    if (lock !== null) {
      return lock;
    }
    node = step.to;
  }
  return null;
}

/** Le même contenu, quel que soit l'ordre des champs. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    typeof entry === "object" && entry !== null && !Array.isArray(entry)
      ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b)))
      : entry,
  );
}
