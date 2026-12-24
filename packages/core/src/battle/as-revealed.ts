import type { PokemonInstance } from "../types/pokemon-instance";

/** `pokemon` as whoever faces it knows it: an item or a talent not seen yet is left out. */
export function asRevealed(pokemon: PokemonInstance): PokemonInstance {
  const { heldItemId, ...rest } = pokemon;
  return {
    ...rest,
    ...(pokemon.revealedItem === true && heldItemId !== undefined ? { heldItemId } : {}),
    ...(pokemon.revealedAbility === true ? {} : { abilitySuppressed: true, unburdenActive: false }),
  };
}
