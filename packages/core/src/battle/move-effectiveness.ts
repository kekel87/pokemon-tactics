import type { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { TypeChart } from "../types/type-chart";
import { getMoveMatchup } from "./damage-calculator";
import { isEffectivelyGrounded, losesTypeImmunities } from "./field-global-system";
import { bypassesGhostImmunity } from "./ghost-immunity-bypass";

/**
 * The type matchup of a move against a target, with everything that bends the chart: the move's own
 * exception (Lyophilisation), Querelleur and Clairvoyance on a Ghost, a grounded Flying type, Point de Mire.
 * Patience strikes everyone alike, Frappe Atlas and Ombre Nocturne all but the immune. Abilities and items that grant an immunity are judged apart.
 */
export function moveEffectiveness(
  state: BattleState,
  typeChart: TypeChart,
  move: MoveDefinition,
  attackerAbilityId: string | undefined,
  defender: PokemonInstance,
  defenderTypes: PokemonType[],
): number {
  if (move.fixedDamage !== undefined && move.damageFromLevel !== true) {
    return 1;
  }
  const matchup = getMoveMatchup(
    move,
    defenderTypes,
    typeChart,
    bypassesGhostImmunity(attackerAbilityId, defender),
    isEffectivelyGrounded(state, defender),
    losesTypeImmunities(state, defender),
  );
  return move.damageFromLevel === true ? Math.min(1, Math.ceil(matchup)) : matchup;
}

/** Cage Éclair on a Ground type: the one status move that the type chart stops. */
export function isStatusMoveImmune(
  state: BattleState,
  typeChart: TypeChart,
  move: MoveDefinition,
  attackerAbilityId: string | undefined,
  defender: PokemonInstance,
  defenderTypes: PokemonType[],
): boolean {
  return (
    move.respectsTypeImmunity === true &&
    moveEffectiveness(state, typeChart, move, attackerAbilityId, defender, defenderTypes) === 0
  );
}
