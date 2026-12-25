import { BASE_OBEDIENCE_LEVEL } from "@pokemon-tactic/core";
import { regionOf } from "../story/regions";
import type { AdventureSave, OwnedPokemon } from "./adventure-save";
import { currentBalance } from "./balance";

/** L'obéissance (decision-1212) : seuls les Pokémon venus d'une autre région peuvent ignorer un ordre. */

/** Le niveau jusqu'où obéissent les Pokémon venus d'ailleurs, d'après les badges de la région en cours. */
export function obedienceCap(save: AdventureSave): number {
  const reached = regionOf(save).story.obedience.filter(({ badge }) => save.badges.includes(badge));
  return Math.max(BASE_OBEDIENCE_LEVEL, ...reached.map(({ level }) => level));
}

export function mayDisobey(save: AdventureSave, pokemon: OwnedPokemon): boolean {
  return (
    currentBalance().disobedience &&
    pokemon.origin !== save.region &&
    pokemon.level > obedienceCap(save)
  );
}

/** Le badge qui ferait obéir ce Pokémon, ou `null` s'il obéit déjà. */
export function missingObedienceBadge(save: AdventureSave, pokemon: OwnedPokemon): string | null {
  if (!mayDisobey(save, pokemon)) {
    return null;
  }
  const { obedience } = regionOf(save).story;
  return obedience.find(({ level }) => level >= pokemon.level)?.badge ?? null;
}
