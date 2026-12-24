import { FieldTerrain } from "../enums/field-terrain";
import type { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { abilityStatusBlock } from "./ability-status-block";
import { isProtectedFromStatus } from "./aura-system";
import { isOnFieldTerrain } from "./field-terrain-system";
import { corrodesTypeImmunity, isImmuneToStatusByType } from "./handlers/handle-status";
import { canReceiveSleep } from "./sleep-eligibility";
import { isMajorStatus } from "./stat-modifier";
import { flowerVeilBlock } from "./veil-system";

export interface StatusSuffering {
  state: BattleState;
  /** The mon whose talent or shield gives the status; the holder itself for an orb. */
  source: PokemonInstance;
  /** The mon that would suffer it. */
  target: PokemonInstance;
  targetTypes: PokemonType[];
  status: StatusType;
  abilityRegistry: AbilityHandlerRegistry | undefined;
}

/**
 * Everything that keeps a status no move inflicts away from `target`: talents, Blockhaus, Orbe Toxique,
 * Orbe Flamme (Showdown's `trySetStatus`).
 */
export function canSufferStatus({
  state,
  source,
  target,
  targetTypes,
  status,
  abilityRegistry,
}: StatusSuffering): boolean {
  const isMajor = isMajorStatus(status);
  const alreadyHas = isMajor
    ? target.statusEffects.some(({ type }) => isMajorStatus(type))
    : target.volatileStatuses.some(({ type }) => type === status);
  if (
    target.currentHp <= 0 ||
    // An Aventure trainer catches nothing (plan 255).
    target.isTrainer === true ||
    alreadyHas ||
    (isImmuneToStatusByType(targetTypes, status) &&
      !corrodesTypeImmunity(abilityRegistry, source, status)) ||
    isProtectedFromStatus(state, source, target, status).protected ||
    flowerVeilBlock({ state, target, targetTypes, source }, status) !== undefined ||
    ((isMajor || status === StatusType.Confused) &&
      isOnFieldTerrain(state, target, targetTypes, FieldTerrain.Misty))
  ) {
    return false;
  }
  return status === StatusType.Asleep
    ? canReceiveSleep(state, target, targetTypes, abilityRegistry)
    : !abilityStatusBlock(state, target, status, abilityRegistry).blocked;
}
