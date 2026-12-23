import { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { isLevitatedByMove } from "./effective-flying";

/**
 * Immunities the type chart can't tell: Synchropeine (synchronoise) on a target sharing no type with
 * the user, and Ground moves on a target lifted by Vol Magnétik or Lévikinésie.
 */
export function isCircumstantiallyImmune(
  state: BattleState,
  move: MoveDefinition,
  attackerTypes: readonly PokemonType[],
  defender: PokemonInstance,
  defenderTypes: readonly PokemonType[],
): boolean {
  if (
    move.requiresSharedType === true &&
    !attackerTypes.some((type) => defenderTypes.includes(type))
  ) {
    return true;
  }
  return (
    move.type === PokemonType.Ground &&
    move.hitsAirborne !== true &&
    isLevitatedByMove(state, defender)
  );
}

/** The same immunities, as the damage forecast reads them. */
export function withCircumstantialImmunity(
  state: BattleState,
  move: MoveDefinition,
  attackerTypes: readonly PokemonType[],
  defender: PokemonInstance,
  defenderTypes: readonly PokemonType[],
): MoveDefinition {
  if (!isCircumstantiallyImmune(state, move, attackerTypes, defender, defenderTypes)) {
    return move;
  }
  const against = defenderTypes[0];
  // A typeless target has no matchup to zero out: the power goes instead.
  return against === undefined
    ? { ...move, power: 0 }
    : { ...move, typeEffectivenessOverride: { against, multiplier: 0 } };
}
