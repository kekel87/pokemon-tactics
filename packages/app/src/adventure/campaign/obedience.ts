import { BASE_OBEDIENCE_LEVEL } from "@pokemon-tactic/core";
import type { ObedienceStep } from "@pokemon-tactic/data";
import { regionBadgeCount, regionOf } from "../story/regions";
import type { AdventureSave, OwnedPokemon } from "./adventure-save";
import { hasFlag } from "./adventure-store";
import { currentBalance } from "./balance";

/** L'obéissance (decision-1212) : seuls les Pokémon venus d'une autre région peuvent ignorer un ordre. */

/** Le niveau jusqu'où obéissent les Pokémon venus d'ailleurs, d'après les badges de la région en cours. */
export function obedienceCap(save: AdventureSave): number {
  const { obedience, obedienceAtStart = BASE_OBEDIENCE_LEVEL } = regionOf(save).story;
  const reached = obedience.filter((step) => {
    if ("badgeCount" in step) {
      return regionBadgeCount(save) >= step.badgeCount;
    }
    return "badge" in step ? save.badges.includes(step.badge) : hasFlag(save, step.flag);
  });
  return Math.max(obedienceAtStart, ...reached.map(({ level }) => level));
}

export function mayDisobey(save: AdventureSave, pokemon: OwnedPokemon): boolean {
  return (
    currentBalance().disobedience &&
    pokemon.origin !== save.region &&
    pokemon.level > obedienceCap(save)
  );
}

/** Ce qui ferait obéir ce Pokémon (un badge, ou la Ligue gagnée), ou `null` s'il obéit déjà. */
export function missingObedience(save: AdventureSave, pokemon: OwnedPokemon): ObedienceStep | null {
  if (!mayDisobey(save, pokemon)) {
    return null;
  }
  const { obedience } = regionOf(save).story;
  return obedience.find(({ level }) => level >= pokemon.level) ?? null;
}
