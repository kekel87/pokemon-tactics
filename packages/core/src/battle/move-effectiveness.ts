import type { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { TypeChart } from "../types/type-chart";
import { getTypeEffectiveness } from "./damage-calculator";
import { isEffectivelyGrounded } from "./field-global-system";
import { bypassesGhostImmunity } from "./ghost-immunity-bypass";

/**
 * The type matchup of a move against a target, with everything that bends the chart: the move's own
 * exception (Lyophilisation), Querelleur and Clairvoyance on a Ghost, a grounded Flying type.
 * Abilities and items that grant an immunity are judged apart.
 */
export function moveEffectiveness(
  state: BattleState,
  typeChart: TypeChart,
  move: MoveDefinition,
  attackerAbilityId: string | undefined,
  defender: PokemonInstance,
  defenderTypes: PokemonType[],
): number {
  return getTypeEffectiveness(
    move.type,
    defenderTypes,
    typeChart,
    move.typeEffectivenessOverride,
    bypassesGhostImmunity(attackerAbilityId, defender),
    isEffectivelyGrounded(state, defender),
  );
}
