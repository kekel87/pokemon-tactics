import type { AdventureSave, OwnedPokemon } from "./adventure-save";

/** Le joueur aligne cinq Pokémon au plus, son dresseur en plus. */
const MAX_DEPLOYED = 5;
/** Un Pokémon de plus que les dresseurs adverses, deux de plus que des sauvages. */
const TRAINER_ADVANTAGE = 1;
const WILD_ADVANTAGE = 2;
const MAX_GROUPED_FOES = 6;
const MIN_STANDING_FOR_GROUPS = 3;

function standingTeam(save: AdventureSave): OwnedPokemon[] {
  return save.team.filter((pokemon) => pokemon.currentHp > 0);
}

/** Pokémon du joueur alignés : les premiers debout, au plus adversaires + 1 (+ 2 contre des sauvages). */
export function deployedTeam(save: AdventureSave, foeCount: number, wild: boolean): OwnedPokemon[] {
  const wanted = foeCount + (wild ? WILD_ADVANTAGE : TRAINER_ADVANTAGE);
  return standingTeam(save).slice(0, Math.min(MAX_DEPLOYED, Math.max(2, wanted)));
}

/**
 * Le plafond d'un combat groupé (plan 313) : un Pokémon adverse de plus que les Pokémon debout, 6 au
 * maximum. En dessous de trois debout, personne ne se regroupe.
 */
export function largestGroupedFoeTeam(save: AdventureSave): number {
  const standing = standingTeam(save).length;
  return standing < MIN_STANDING_FOR_GROUPS ? 0 : Math.min(MAX_GROUPED_FOES, standing + 1);
}
