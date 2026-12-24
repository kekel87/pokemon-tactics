import { Category } from "../enums/category";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";

/** What the talent of its user does to the Charge Time cost of a move. */
export function abilityCtMultiplier(
  registry: AbilityHandlerRegistry | undefined,
  pokemon: PokemonInstance,
  move: MoveDefinition,
): number {
  const ability = registry?.getForPokemon(pokemon);
  // Frein (stall): no priority bracket on the grid, so every move costs more CT.
  const allMoves = ability?.moveCtMultiplier ?? 1;
  const statusOnly = move.category === Category.Status ? (ability?.statusMoveCtMultiplier ?? 1) : 1;
  const conditional = ability?.moveCtMultiplierFor?.(pokemon, move) ?? 1;
  return allMoves * statusOnly * conditional;
}
