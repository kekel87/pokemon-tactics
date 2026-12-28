import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { getFieldTerrainAt } from "./field-terrain-system";

/** Esprit Frappeur wants an item on its target, Métalliroue a field terrain under it. */
export function lacksTargetRequirement(
  state: BattleState,
  move: MoveDefinition,
  target: PokemonInstance,
): boolean {
  return (
    (move.requiresTargetItem === true && target.heldItemId === undefined) ||
    (move.requiresTargetFieldTerrain === true && getFieldTerrainAt(state, target.position) === null)
  );
}

/** The same, for whoever may not know yet what the target holds. */
export function isKnownToLackRequirement(
  state: BattleState,
  move: MoveDefinition,
  target: PokemonInstance,
  isItemKnown: boolean,
): boolean {
  return (
    (move.requiresTargetItem !== true || isItemKnown) && lacksTargetRequirement(state, move, target)
  );
}

/** Coup Bas and its likes: the last action of the target was an attack. */
export function hasJustAttacked(target: PokemonInstance): boolean {
  return (
    target.lastActedAtAction !== undefined &&
    target.lastOffensiveActionAtAction === target.lastActedAtAction
  );
}
