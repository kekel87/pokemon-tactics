import type { PokemonInstance } from "../types/pokemon-instance";

/** `pokemon` as whoever faces it knows it: an item or a talent not seen yet is left out. */
export function asRevealed(pokemon: PokemonInstance): PokemonInstance {
  const { heldItemId, megaEvolution, ...rest } = pokemon;
  const isItemSeen = pokemon.revealedItem === true;
  return {
    ...rest,
    ...(isItemSeen && heldItemId !== undefined ? { heldItemId } : {}),
    ...(isItemSeen && megaEvolution !== undefined ? { megaEvolution } : {}),
    ...(pokemon.revealedAbility === true ? {} : { abilitySuppressed: true, unburdenActive: false }),
  };
}
