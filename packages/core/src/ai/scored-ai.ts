import type { BattleEngine } from "../battle/BattleEngine";
import { getEffectivePowerFloor } from "../battle/dynamic-power-system";
import { isHealingMove } from "../battle/heal-block-system";
import { ActionKind } from "../enums/action-kind";
import { CallMoveSourceKind } from "../enums/call-move-source-kind";
import { EffectKind } from "../enums/effect-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { TargetingKind } from "../enums/targeting-kind";
import type { Action } from "../types/action";
import type { AiProfile } from "../types/ai-profile";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { RandomFn } from "../utils/prng";
import { type ChoiceMemo, firstStopTowardsAnAttack, scoreAction } from "./action-scorer";
import { pickAiHitAndRunRetreat } from "./pick-hit-and-run-retreat";

/**
 * Nombre de passages par la MÊME position toléré avant que le filet ne dévie le choix.
 *
 * 2 et non 1 : repasser une fois par une position est banal — deux Pokemon qui se croisent, un tour de
 * recharge. C'est la TROISIÈME occurrence qui dit qu'on tourne, et c'est le seuil des échecs (triple
 * répétition).
 *
 * ⚠️ Doit rester STRICTEMENT inférieur à `MAX_REPETITION_SIGNAL`, sinon le filet ne dévie jamais —
 * son signal plafonné n'atteindrait pas ce seuil. Un test tient ce contrat : les deux constantes
 * vivent dans des fichiers différents et rien d'autre ne les relie.
 */
const TOLERATED_REPEATS = 2;

export function pickScoredAction(
  legalActions: Action[],
  state: BattleState,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  profile: AiProfile,
  random: RandomFn,
  /**
   * Signal du filet anti-boucle (`RepetitionGuard.observe`), déjà plafonné à
   * `MAX_REPETITION_SIGNAL`. Au-delà de `TOLERATED_REPEATS`, l'IA joue autre chose au lieu de rejouer
   * l'optimum qui l'a ramenée ici. Omis : aucun filet, comportement d'avant le plan 214.
   */
  repetitions = 0,
  /** Verdict of `HealingGuard.observe`: nobody weakens any more, so stop healing or hiding, strike or walk to the foe. */
  isGoingNowhere = false,
): Action {
  // Taking a step back is for a player who thinks aloud: the AI would step out again, forever.
  const choices = legalActions.filter(
    (action) =>
      action.kind !== ActionKind.UndoMove && !(isGoingNowhere && isStalling(action, moveRegistry)),
  );
  const first = choices[0];
  if (!first) {
    throw new Error("No legal actions available");
  }

  if (choices.length === 1) {
    return enrichHitAndRunRetreat(
      enrichCalledMove(first, state, moveRegistry, engine, random),
      state,
      moveRegistry,
      engine,
      random,
    );
  }

  const choice: ChoiceMemo = {};
  const scoreAll = (isAtStandstill: boolean) =>
    choices
      .map((action) => ({
        action,
        score: scoreAction(action, state, moveRegistry, engine, profile, isAtStandstill, choice),
      }))
      .sort((a, b) => b.score - a.score);
  const rank = (isAtStandstill: boolean) => {
    const scored = scoreAll(isAtStandstill);
    const viable = scored.filter((entry) => entry.score >= 0);
    return viable.length > 0 ? viable : scored;
  };
  const ranking = rank(false);
  const topN = ranking.slice(0, Math.max(1, profile.topN));

  let picked: Action;
  if (repetitions > TOLERATED_REPEATS) {
    /*
     * 🔴 On tourne en rond : on DÉVIE, au lieu de rejouer l'optimum qui nous a ramenés ici. L'IA prend la
     * meilleure AUTRE action, notée sans la peur d'être exposée : c'est souvent elle qui fige le combat.
     *
     * On écarte tout le jeu habituel (`isSamePlay`) : passer en tournant le dos ou viser la case d'à côté ne
     * débloque rien. Une seule habitude est écartée, quel que soit le compteur : une IA qui joue de plus en
     * plus mal ALLONGE les parties (plan 214).
     *
     * Déterministe de bout en bout : aucun appel à `random`. Les deux pairs d'une partie en ligne dévient
     * donc au même tour, vers la même action.
     */
    const usual = ranking[0]?.action ?? first;
    picked = rank(true).find((entry) => !isSamePlay(entry.action, usual))?.action ?? usual;
  } else if (profile.randomWeight <= 0) {
    picked = topN[0]?.action ?? first;
  } else if (random() < profile.randomWeight) {
    const index = Math.floor(random() * topN.length);
    picked = topN[index]?.action ?? first;
  } else {
    picked = topN[0]?.action ?? first;
  }

  const isIdle = picked.kind === ActionKind.EndTurn || picked.kind === ActionKind.Move;
  if (isGoingNowhere && isIdle) {
    const attacks = scoreAll(true).filter(({ action }) => isAttack(action, moveRegistry));
    picked =
      attacks.find(({ score }) => score > 0)?.action ??
      attacks.find(({ action }) => weakensOnlyFoes(action, state, engine))?.action ??
      stepTowardsTheFoe(choices, state, moveRegistry, engine, profile) ??
      picked;
  }

  return enrichHitAndRunRetreat(
    enrichCalledMove(picked, state, moveRegistry, engine, random),
    state,
    moveRegistry,
    engine,
    random,
  );
}

/** The way round may lead away from the foe for a while: the scores, which want each step closer, miss it. */
function stepTowardsTheFoe(
  choices: Action[],
  state: BattleState,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  profile: AiProfile,
): Action | undefined {
  const mon = state.pokemon.get(state.activePokemonId);
  if (!mon || !choices.some(({ kind }) => kind === ActionKind.Move)) {
    return undefined;
  }
  const stop = firstStopTowardsAnAttack(mon, state, moveRegistry, engine, profile);
  return choices.find((action) => {
    const end = action.kind === ActionKind.Move ? action.path.at(-1) : undefined;
    return end !== undefined && end.x === stop?.x && end.y === stop.y;
  });
}

function isAttack(action: Action, moveRegistry: Map<string, MoveDefinition>): boolean {
  const move = action.kind === ActionKind.UseMove ? moveRegistry.get(action.moveId) : undefined;
  return move !== undefined && getEffectivePowerFloor(move) > 0;
}

/** Even a blow that costs its user everything ends a battle that would last forever. */
function weakensOnlyFoes(action: Action, state: BattleState, engine: BattleEngine): boolean {
  const user = state.pokemon.get(state.activePokemonId);
  if (user === undefined || action.kind !== ActionKind.UseMove) {
    return false;
  }
  const { moveId, targetPosition } = action;
  const struck = engine
    .tilesHitBy(user.id, moveId, targetPosition)
    .map((tile) => state.pokemon.get(engine.getGrid().getOccupant(tile) ?? ""))
    .filter((mon) => mon !== undefined && mon.id !== user.id && mon.currentHp > 0);
  return (
    struck.every((mon) => mon?.playerId !== user.playerId) &&
    struck.some(
      (mon) =>
        mon !== undefined &&
        (engine.estimateDamage(user.id, moveId, mon.id, targetPosition)?.max ?? 0) > 0 &&
        !engine.isMoveWastedOn(
          user.id,
          moveId,
          mon.id,
          mon.revealedAbility === true,
          undefined,
          targetPosition,
        ),
    )
  );
}

/** Champ Herbu heals whoever stands on it, foe included. */
function growsGrass(move: MoveDefinition): boolean {
  return move.effects.some(
    (effect) =>
      effect.kind === EffectKind.PostFieldTerrain && effect.terrain === FieldTerrain.Grassy,
  );
}

/** Leftovers pay back a Clonage that soaks up every blow, as well as a heal would. */
function postsSubstitute(move: MoveDefinition): boolean {
  return move.effects.some((effect) => effect.kind === EffectKind.PostSubstitute);
}

function isStalling(action: Action, moveRegistry: Map<string, MoveDefinition>): boolean {
  const move = action.kind === ActionKind.UseMove ? moveRegistry.get(action.moveId) : undefined;
  return move !== undefined && (isHealingMove(move) || growsGrass(move) || postsSubstitute(move));
}

/** Passing whichever way it faces, the same move wherever it aims, the same step. */
export function isSamePlay(action: Action, usual: Action): boolean {
  if (action.kind === ActionKind.UseMove && usual.kind === ActionKind.UseMove) {
    return action.moveId === usual.moveId;
  }
  if (action.kind === ActionKind.Move && usual.kind === ActionKind.Move) {
    const end = action.path.at(-1);
    const usualEnd = usual.path.at(-1);
    return end?.x === usualEnd?.x && end?.y === usualEnd?.y;
  }
  return action.kind === usual.kind;
}

/**
 * Move-copy (plan 144): resolve a call-move the AI committed to (Métronome / Blabla Dodo / Mimique /
 * Photocopie) and re-target it. `prepareCalledMove` rolls / reads the called move and pins it on the
 * caster (so the subsequent submitAction swaps to it); the action's target is then re-pointed at the
 * called move's best legal tile — an enemy when the rolled move can reach one, otherwise its first
 * valid tile. Target-last (Mimique) anchors on the nearest enemy that has acted. A failed resolution
 * leaves the action as-is (it fizzles at execution — turn still spent, no crash).
 */
function enrichCalledMove(
  action: Action,
  state: BattleState,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  random: RandomFn,
): Action {
  if (action.kind !== ActionKind.UseMove) {
    return action;
  }
  const move = moveRegistry.get(action.moveId);
  if (!move || move.callMove === undefined) {
    return action;
  }
  const caster = state.pokemon.get(action.pokemonId);
  if (!caster) {
    return action;
  }

  let selectedTargetId: string | undefined;
  if (move.callMove === CallMoveSourceKind.TargetLast) {
    selectedTargetId = nearestEnemyWithLastMove(caster, state, engine.legalAimsOf(action.moveId));
    if (selectedTargetId === undefined) {
      return action;
    }
  }

  const prepared = engine.prepareCalledMove(caster.id, action.moveId, selectedTargetId);
  if ("failed" in prepared) {
    return action;
  }

  const candidates = engine
    .getLegalActions(caster.playerId)
    .filter(
      (candidate): candidate is Extract<Action, { kind: typeof ActionKind.UseMove }> =>
        candidate.kind === ActionKind.UseMove && candidate.moveId === action.moveId,
    );
  if (candidates.length === 0) {
    return engine.withCopiedMon(action);
  }
  const isStanding = (mon: PokemonInstance | undefined): mon is PokemonInstance =>
    mon !== undefined && mon.id !== caster.id && mon.currentHp > 0;
  const occupantOf = (tile: Position) =>
    state.pokemon.get(engine.getGrid().getOccupant(tile) ?? "");
  // The most foes, then the fewest allies, then right on a foe.
  const aims = candidates.map((candidate) => {
    const hit = engine
      .tilesHitBy(caster.id, action.moveId, candidate.targetPosition)
      .map(occupantOf)
      .filter(isStanding);
    const foes = hit.filter((mon) => mon.playerId !== caster.playerId).length;
    const aimed = occupantOf(candidate.targetPosition);
    const isOnFoe = isStanding(aimed) && aimed.playerId !== caster.playerId;
    const isFatal =
      engine.previewDash(caster.id, action.moveId, candidate.targetPosition)?.isFatal === true;
    return { candidate, foes, allies: hit.length - foes, isOnFoe, isFatal };
  });
  // The called move is fixed by now: only its aim can keep a dash out of the lava.
  const survivable = aims.filter(({ isFatal }) => !isFatal);
  const choices = survivable.length > 0 ? survivable : aims;
  const [best] = choices
    .filter(({ foes }) => foes > 0)
    .sort(
      (a, b) => b.foes - a.foes || a.allies - b.allies || Number(b.isOnFoe) - Number(a.isOnFoe),
    );
  const enemyTargeted = best?.candidate;
  const chosen =
    enemyTargeted ?? choices[Math.floor(random() * choices.length)]?.candidate ?? candidates[0];
  return engine.withCopiedMon(chosen ?? action);
}

/** Nearest living enemy in reach that has used a move (drives Mimique's target-last resolution). */
function nearestEnemyWithLastMove(
  caster: PokemonInstance,
  state: BattleState,
  aims: readonly Position[],
): string | undefined {
  let bestId: string | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const pokemon of state.pokemon.values()) {
    if (
      pokemon.playerId === caster.playerId ||
      pokemon.currentHp <= 0 ||
      pokemon.lastUsedMoveId === undefined ||
      !aims.some((aim) => aim.x === pokemon.position.x && aim.y === pokemon.position.y)
    ) {
      continue;
    }
    const distance =
      Math.abs(pokemon.position.x - caster.position.x) +
      Math.abs(pokemon.position.y - caster.position.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestId = pokemon.id;
    }
  }
  return bestId;
}

function enrichHitAndRunRetreat(
  action: Action,
  state: BattleState,
  moveRegistry: Map<string, MoveDefinition>,
  engine: BattleEngine,
  random: RandomFn,
): Action {
  if (action.kind !== ActionKind.UseMove) {
    return action;
  }
  const move = moveRegistry.get(action.moveId);
  if (!move || move.targeting.kind !== TargetingKind.HitAndRun) {
    return action;
  }
  const caster = state.pokemon.get(action.pokemonId);
  if (!caster) {
    return action;
  }
  const enemies: PokemonInstance[] = [];
  for (const pokemon of state.pokemon.values()) {
    if (pokemon.playerId !== caster.playerId && pokemon.currentHp > 0) {
      enemies.push(pokemon);
    }
  }
  const retreats = engine.retreatTilesOf(caster.id, action.moveId);
  const retreatPosition = pickAiHitAndRunRetreat(
    caster.position,
    move.targeting.retreatRange,
    engine.getGrid(),
    enemies,
    random,
    (position) => !retreats.some((tile) => tile.x === position.x && tile.y === position.y),
  );
  if (retreatPosition === null) {
    return action;
  }
  return { ...action, retreatPosition };
}
