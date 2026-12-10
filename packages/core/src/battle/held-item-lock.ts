import type { HeldItemId } from "../enums/held-item-id";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * True when `itemId` can't change hands between these mons: one of them is the species that keeps
 * it (Arceus and a Plate, Giratina and the Griseous Orb). Covers removal, theft, swap and fling.
 */
export function isHeldItemLocked(
  itemId: HeldItemId | undefined,
  ...pokemon: PokemonInstance[]
): boolean {
  return (
    itemId !== undefined && pokemon.some((mon) => mon.lockedHeldItemIds?.includes(itemId) === true)
  );
}
