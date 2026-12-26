import { DynamicPowerKind } from "../enums/dynamic-power-kind";
import { EffectKind } from "../enums/effect-kind";
import { FieldGlobalKind } from "../enums/field-global-kind";
import type { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { currentSpeed, type SpeedContext } from "./current-speed";
import { effectiveAbilityId } from "./effective-ability";
import { effectiveCombatStats } from "./effective-combat-stats";
import { effectiveWeight } from "./effective-weight";
import { isInFieldGlobalZone } from "./field-global-system";
import { isFallen } from "./fighters";
import { happenedSinceLastAction } from "./happened-since-last-action";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { pendingMetronomeSteps } from "./metronome-streak";
import { rolloutEffectivePower } from "./rollout-streak";
import { getEffectiveStat, isMajorStatus } from "./stat-modifier";

interface DynamicPowerInput {
  move: MoveDefinition;
  attacker: PokemonInstance;
  target: PokemonInstance;
  /** Present during real resolution; absent in tooltip previews (state-dependent kinds fall back). */
  battleState?: BattleState;
  /** Present during real resolution; needed by item-driven kinds (fling). */
  itemRegistry?: HeldItemHandlerRegistry;
  /** Present during real resolution; Gyroballe and Boule Élek read the real Speeds on it. */
  speedContext?: SpeedContext;
}

/** `TargetHpScaled` at full HP when the move sets no `maxPower` (Pression Extrême). */
export const TARGET_HP_SCALED_DEFAULT_MAX = 100;

const ECHO_STREAK_MAX = 5;

/** The step Écho (echoed-voice) reaches if `playerId` plays it now: up when the team repeats it. */
export function nextEchoStreak(state: BattleState, playerId: PlayerId, moveId: string): number {
  return state.lastTeamActionMoveId?.[playerId] === moveId
    ? Math.min(ECHO_STREAK_MAX, (state.echoStreak?.[playerId] ?? 0) + 1)
    : 1;
}

type DynamicPowerResolver = (input: DynamicPowerInput) => number;

function hasMajorStatus(pokemon: PokemonInstance): boolean {
  return pokemon.statusEffects.some((effect) => isMajorStatus(effect.type));
}

function isAsleep(pokemon: PokemonInstance): boolean {
  return pokemon.statusEffects.some((effect) => effect.type === StatusType.Asleep);
}

function isPoisoned(pokemon: PokemonInstance): boolean {
  return pokemon.statusEffects.some(
    (effect) => effect.type === StatusType.Poisoned || effect.type === StatusType.BadlyPoisoned,
  );
}

function sumPositiveStages(pokemon: PokemonInstance): number {
  let total = 0;
  for (const stat of Object.values(StatName)) {
    const stage = pokemon.statStages[stat];
    if (stage > 0) {
      total += stage;
    }
  }
  return total;
}

/** flail / reversal — power by the user's HP fraction expressed in 48ths. */
function lowHpPower(pokemon: PokemonInstance): number {
  const fraction = pokemon.maxHp > 0 ? Math.floor((48 * pokemon.currentHp) / pokemon.maxHp) : 0;
  if (fraction <= 1) {
    return 200;
  }
  if (fraction <= 4) {
    return 150;
  }
  if (fraction <= 9) {
    return 100;
  }
  if (fraction <= 16) {
    return 80;
  }
  if (fraction <= 32) {
    return 40;
  }
  return 20;
}

/** Without a board (tooltips), the Speed counts its stages alone. */
function speedOf({ speedContext }: DynamicPowerInput, pokemon: PokemonInstance): number {
  return speedContext === undefined
    ? getEffectiveStat(effectiveCombatStats(pokemon).speed, pokemon.statStages[StatName.Speed])
    : currentSpeed(speedContext, pokemon);
}

/** electro-ball — power by the user/target speed ratio. */
function speedRatioPower(input: DynamicPowerInput): number {
  const targetSpeed = speedOf(input, input.target);
  if (targetSpeed <= 0) {
    return 150;
  }
  const ratio = speedOf(input, input.attacker) / targetSpeed;
  if (ratio >= 4) {
    return 150;
  }
  if (ratio >= 3) {
    return 120;
  }
  if (ratio >= 2) {
    return 80;
  }
  if (ratio >= 1) {
    return 60;
  }
  return 40;
}

/** gyro-ball — floor(25 * targetSpeed / userSpeed + 1), capped at 150. */
function speedRatioInversePower(input: DynamicPowerInput): number {
  const userSpeed = speedOf(input, input.attacker);
  if (userSpeed <= 0) {
    return 1;
  }
  return Math.min(150, Math.floor((25 * speedOf(input, input.target)) / userSpeed + 1));
}

/** low-kick / grass-knot — power by the target's body weight in kilograms. */
function targetWeightPower(
  attacker: PokemonInstance,
  target: PokemonInstance,
  state: BattleState | undefined,
): number {
  const weight = effectiveWeight(target, state, attacker);
  if (weight >= 200) {
    return 120;
  }
  if (weight >= 100) {
    return 100;
  }
  if (weight >= 50) {
    return 80;
  }
  if (weight >= 25) {
    return 60;
  }
  if (weight >= 10) {
    return 40;
  }
  return 20;
}

/**
 * heavy-slam / heat-crash — power by how much the user outweighs the target.
 * Uses Showdown's multiplicative comparison (`userWeight >= targetWeight * N`) so the
 * boundaries (e.g. exactly ×3 → 80) match the games exactly.
 */
function weightRatioPower(
  attacker: PokemonInstance,
  target: PokemonInstance,
  state: BattleState | undefined,
): number {
  const userWeight = effectiveWeight(attacker, state);
  const targetWeight = effectiveWeight(target, state, attacker);
  if (userWeight >= targetWeight * 5) {
    return 120;
  }
  if (userWeight >= targetWeight * 4) {
    return 100;
  }
  if (userWeight >= targetWeight * 3) {
    return 80;
  }
  if (userWeight >= targetWeight * 2) {
    return 60;
  }
  return 40;
}

/** last-respects — number of the user's teammates that are currently fainted. */
function faintedAllyCount(attacker: PokemonInstance, battleState?: BattleState): number {
  if (!battleState) {
    return 0;
  }
  let count = 0;
  for (const pokemon of battleState.pokemon.values()) {
    if (
      pokemon.id !== attacker.id &&
      pokemon.playerId === attacker.playerId &&
      isFallen(battleState, pokemon)
    ) {
      count += 1;
    }
  }
  return count;
}

const RESOLVERS: ReadonlyMap<DynamicPowerKind, DynamicPowerResolver> = new Map([
  [
    DynamicPowerKind.SelfStatusDouble,
    ({ move, attacker }) =>
      hasMajorStatus(attacker) && !isAsleep(attacker) ? move.power * 2 : move.power,
  ],
  [
    DynamicPowerKind.TargetStatusDouble,
    ({ move, target }) =>
      // Hypersommeil counts as a status.
      hasMajorStatus(target) || effectiveAbilityId(target) === "comatose"
        ? move.power * 2
        : move.power,
  ],
  [
    DynamicPowerKind.TargetAsleepDouble,
    ({ move, target }) => (isAsleep(target) ? move.power * 2 : move.power),
  ],
  [
    DynamicPowerKind.TargetActedSinceLastAction,
    ({ move, attacker, target }) =>
      happenedSinceLastAction(target.lastActedAtAction, attacker.lastActedAtAction)
        ? move.power * 2
        : move.power,
  ],
  [
    DynamicPowerKind.TargetPoisonedDouble,
    ({ move, target }) => (isPoisoned(target) ? move.power * 2 : move.power),
  ],
  [
    DynamicPowerKind.NoHeldItemDouble,
    ({ move, attacker }) => (attacker.heldItemId === undefined ? move.power * 2 : move.power),
  ],
  [DynamicPowerKind.StoredPower, ({ attacker }) => 20 + 20 * sumPositiveStages(attacker)],
  [DynamicPowerKind.SpeedRatio, speedRatioPower],
  [DynamicPowerKind.SpeedRatioInverse, speedRatioInversePower],
  [DynamicPowerKind.LowHpSelf, ({ attacker }) => lowHpPower(attacker)],
  [
    DynamicPowerKind.TargetHpHalfDouble,
    ({ move, target }) =>
      target.maxHp > 0 && target.currentHp * 2 <= target.maxHp ? move.power * 2 : move.power,
  ],
  [
    DynamicPowerKind.TargetHpScaled,
    ({ move, target }) =>
      target.maxHp > 0
        ? Math.floor(
            ((move.dynamicPower?.maxPower ?? TARGET_HP_SCALED_DEFAULT_MAX) * target.currentHp) /
              target.maxHp,
          )
        : 0,
  ],
  [
    DynamicPowerKind.SelfHpScaled,
    ({ attacker }) =>
      attacker.maxHp > 0 ? Math.floor((150 * attacker.currentHp) / attacker.maxHp) : 0,
  ],
  [
    DynamicPowerKind.TargetWeight,
    ({ attacker, target, battleState }) => targetWeightPower(attacker, target, battleState),
  ],
  [
    DynamicPowerKind.WeightRatio,
    ({ attacker, target, battleState }) => weightRatioPower(attacker, target, battleState),
  ],
  [
    DynamicPowerKind.DamagedByEnemySinceLastAction,
    ({ move, attacker }) =>
      happenedSinceLastAction(attacker.lastDamagedByEnemyAtAction, attacker.lastActedAtAction)
        ? move.power * 2
        : move.power,
  ],
  [
    DynamicPowerKind.TargetDamagedSinceLastAction,
    ({ move, target }) =>
      happenedSinceLastAction(target.lastDamagedAtAction, target.lastActedAtAction)
        ? move.power * 2
        : move.power,
  ],
  [
    DynamicPowerKind.TimesHitScaled,
    ({ move, attacker }) => Math.min(350, move.power + 50 * Math.min(6, attacker.timesHit ?? 0)),
  ],
  [
    DynamicPowerKind.AllyFaintedSinceLastAction,
    ({ move, attacker, battleState }) => {
      const faintStamp = battleState?.lastAllyFaintAtAction?.[attacker.playerId];
      return happenedSinceLastAction(faintStamp, attacker.lastActedAtAction)
        ? move.power * 2
        : move.power;
    },
  ],
  [
    DynamicPowerKind.PreviousMoveFailedDouble,
    ({ move, attacker }) => (attacker.lastMoveFailed === true ? move.power * 2 : move.power),
  ],
  [
    DynamicPowerKind.EchoCrescendo,
    ({ move, attacker, battleState }) =>
      40 * (battleState ? nextEchoStreak(battleState, attacker.playerId, move.id) : 1),
  ],
  [
    DynamicPowerKind.TeamPreviousMoveDouble,
    ({ move, attacker, battleState }) =>
      battleState?.lastTeamActionMoveId?.[attacker.playerId] === move.id
        ? move.power * 2
        : move.power,
  ],
  [
    DynamicPowerKind.AfterTeamPartnerMove,
    ({ move, attacker, battleState }) => {
      const previous = battleState?.lastTeamActionMoveId?.[attacker.playerId];
      const isCombined =
        previous !== undefined && move.dynamicPower?.partnerMoveIds?.includes(previous) === true;
      return isCombined ? (move.dynamicPower?.maxPower ?? move.power) : move.power;
    },
  ],
  [
    DynamicPowerKind.RolloutStreak,
    ({ move, attacker }) => rolloutEffectivePower(attacker, move.id),
  ],
  [
    DynamicPowerKind.SuccessStreakDouble,
    ({ move, attacker }) =>
      Math.min(
        move.dynamicPower?.maxPower ?? Number.POSITIVE_INFINITY,
        move.power * (1 << pendingMetronomeSteps(attacker, move.id)),
      ),
  ],
  [
    DynamicPowerKind.SelfLoweredDouble,
    ({ move, attacker }) => (attacker.hasFreshStatDrop === true ? move.power * 2 : move.power),
  ],
  [
    DynamicPowerKind.AllyFaintCountScaled,
    ({ move, attacker, battleState }) => move.power * (1 + faintedAllyCount(attacker, battleState)),
  ],
  [
    DynamicPowerKind.TargetIdleSinceLastAction,
    ({ move, attacker, target }) =>
      (target.lastActedAtAction ?? -1) <= (attacker.lastActedAtAction ?? -1)
        ? move.power * 2
        : move.power,
  ],
  [
    DynamicPowerKind.HeldItemFling,
    ({ attacker, itemRegistry }) => itemRegistry?.get(attacker.heldItemId ?? "")?.flingPower ?? 0,
  ],
  [DynamicPowerKind.StockpileLayers, ({ attacker }) => 100 * (attacker.stockpileCount ?? 0)],
  [
    DynamicPowerKind.TargetInGravity,
    ({ move, target, battleState }) =>
      battleState !== undefined &&
      isInFieldGlobalZone(battleState, target.position, FieldGlobalKind.Gravity)
        ? move.power * 1.5
        : move.power,
  ],
  [
    DynamicPowerKind.AfterTwinMove,
    ({ move, battleState }) =>
      move.dynamicPower?.twinMoveId !== undefined &&
      battleState?.lastLandedMoveId === move.dynamicPower.twinMoveId
        ? move.power * 2
        : move.power,
  ],
  [DynamicPowerKind.HeldBerryGift, ({ move }) => move.power],
]);

/**
 * Returns the move unchanged when it has no `dynamicPower`, otherwise a clone whose `power`
 * is recomputed from battle state (clamped to a minimum of 1 so damage is never skipped).
 */
export function resolveDynamicPower(
  move: MoveDefinition,
  attacker: PokemonInstance,
  target: PokemonInstance,
  speedContext?: SpeedContext,
): MoveDefinition {
  if (!move.dynamicPower) {
    return move;
  }
  const resolver = RESOLVERS.get(move.dynamicPower.kind);
  if (!resolver) {
    return move;
  }
  const resolved = resolver({
    move,
    attacker,
    target,
    battleState: speedContext?.state,
    itemRegistry: speedContext?.itemRegistry,
    speedContext,
  });
  const power = Math.max(1, Math.floor(resolved * (move.dynamicPowerMultiplier ?? 1)));
  return { ...move, power };
}

/**
 * Power value to use when classifying a move as "damaging" without a battle context
 * (AI heuristics, threat detection). A move with `dynamicPower` may have a reference
 * `power` of 0 yet always deals damage, so treat it as at least 1. Same for Baston and Cadeau,
 * whose effect sets the power.
 */
export function getEffectivePowerFloor(move: MoveDefinition): number {
  const powerSetByEffect = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.Present ||
      (effect.kind === EffectKind.Damage && effect.teamBeatUp === true),
  );
  if (move.dynamicPower || powerSetByEffect) {
    return Math.max(1, move.power);
  }
  return move.power;
}
