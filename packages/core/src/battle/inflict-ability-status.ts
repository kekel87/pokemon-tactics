import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import type { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { StatusRules } from "../types/status-rules";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { abilityStatusBlock } from "./ability-status-block";
import { isProtectedFromStatus } from "./aura-system";
import { isOnFieldTerrain } from "./field-terrain-system";
import {
  corrodesTypeImmunity,
  getStatusDuration,
  isImmuneToStatusByType,
  isVolatileStatus,
} from "./handlers/handle-status";
import { applySleep, canReceiveSleep } from "./sleep-eligibility";
import { isMajorStatus } from "./stat-modifier";
import { statusVeilBlock } from "./veil-system";

export interface AbilityStatusInput {
  state: BattleState;
  /** The mon whose talent (or Bec-Canon in charge) gives the status. */
  source: PokemonInstance;
  sourceTypes: PokemonType[];
  /** The mon that would suffer it. */
  target: PokemonInstance;
  targetTypes: PokemonType[];
  status: StatusType;
  random: RandomFn;
  abilityRegistry: AbilityHandlerRegistry | undefined;
  statusRules?: StatusRules;
}

/**
 * The one way a status goes from a reaction to a mon, without a status move: Statik, Pose Spore, Chaîne
 * Toxique, Synchro, Bec-Canon. Everything that keeps a status away from `target` counts, and stops it
 * without a word (Showdown's `trySetStatus`). A Clone does not: the status is no part of the hit.
 * @returns the status event first, or nothing at all when the status did not take.
 */
export function inflictAbilityStatus(input: AbilityStatusInput): BattleEvent[] {
  const { state, source, target, status, random, abilityRegistry, statusRules } = input;
  if (!canSuffer(input)) {
    return [];
  }
  const events: BattleEvent[] = [];
  if (status === StatusType.Asleep) {
    events.push(...applySleep(target, random, statusRules, abilityRegistry));
  } else {
    if (isVolatileStatus(status)) {
      target.volatileStatuses.push({
        type: status,
        remainingTurns: getStatusDuration(status, random, statusRules) ?? -1,
        ...(status === StatusType.Infatuated ? { sourceId: source.id } : {}),
      });
    } else {
      target.statusEffects.push({ type: status, remainingTurns: null });
    }
    events.push({ type: BattleEventType.StatusApplied, targetId: target.id, status });
  }
  if (isMajorStatus(status)) {
    const reaction = abilityRegistry?.getForPokemon(target)?.onAfterStatusReceived?.({
      self: target,
      source,
      status,
      state,
      selfTypes: input.targetTypes,
      sourceTypes: input.sourceTypes,
      random,
      abilityRegistry,
    });
    events.push(...(reaction ?? []));
  }
  return events;
}

function canSuffer({
  state,
  source,
  target,
  targetTypes,
  status,
  abilityRegistry,
}: AbilityStatusInput): boolean {
  const isMajor = isMajorStatus(status);
  const alreadyHas = isMajor
    ? target.statusEffects.some(({ type }) => isMajorStatus(type))
    : target.volatileStatuses.some(({ type }) => type === status);
  if (
    target.currentHp <= 0 ||
    alreadyHas ||
    (isImmuneToStatusByType(targetTypes, status) &&
      !corrodesTypeImmunity(abilityRegistry, source, status)) ||
    isProtectedFromStatus(state, source, target, status).protected ||
    ((isMajor || status === StatusType.Confused) &&
      isOnFieldTerrain(state, target, targetTypes, FieldTerrain.Misty))
  ) {
    return false;
  }
  return status === StatusType.Asleep
    ? canReceiveSleep(state, target, targetTypes, abilityRegistry)
    : !abilityStatusBlock(state, target, status, abilityRegistry).blocked &&
        statusVeilBlock(state, target, status, source) === undefined;
}
