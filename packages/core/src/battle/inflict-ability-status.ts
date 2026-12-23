import { BattleEventType } from "../enums/battle-event-type";
import type { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { StatusRules } from "../types/status-rules";
import type { RandomFn } from "../utils/prng";
import { canSufferStatus, type StatusSuffering } from "./can-suffer-status";
import { getStatusDuration, isVolatileStatus } from "./handlers/handle-status";
import { applySleep } from "./sleep-eligibility";
import { isMajorStatus } from "./stat-modifier";

export interface AbilityStatusInput extends StatusSuffering {
  sourceTypes: PokemonType[];
  random: RandomFn;
  statusRules?: StatusRules;
}

/**
 * The one way a status goes from a reaction to a mon, without a status move: Statik, Pose Spore, Chaîne
 * Toxique, Synchro, Bec-Canon, Blockhaus, Rempart Brûlant. Everything that keeps a status away from `target` counts, and stops it
 * without a word (Showdown's `trySetStatus`). A Clone does not: the status is no part of the hit.
 * @returns the status event first, or nothing at all when the status did not take.
 */
export function inflictAbilityStatus(input: AbilityStatusInput): BattleEvent[] {
  const { state, source, target, status, random, abilityRegistry, statusRules } = input;
  if (!canSufferStatus(input)) {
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
