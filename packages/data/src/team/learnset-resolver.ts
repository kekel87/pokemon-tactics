import { POKEMON_INDEX } from "../loaders/reference-index";
import { tacticalOverrides } from "../overrides/tactical";
import { getExtraLearnsetMoves, getPastGameMoves } from "./learnset-extensions";

const legalMovesByPokemonId = new Map<string, ReadonlySet<string>>();

export function getLegalMoves(pokemonId: string): ReadonlySet<string> {
  const cached = legalMovesByPokemonId.get(pokemonId);
  if (cached) {
    return cached;
  }
  const result = new Set<string>();
  const visited = new Set<string>();
  let current: string | null = pokemonId;
  while (current !== null && !visited.has(current)) {
    visited.add(current);
    const reference = POKEMON_INDEX.get(current);
    if (reference === undefined) {
      break;
    }
    for (const entry of reference.learnset.levelUp) {
      result.add(entry.move);
    }
    for (const move of reference.learnset.tm) {
      result.add(move);
    }
    for (const move of reference.learnset.tutor) {
      result.add(move);
    }
    current = reference.evolvesFrom;
  }
  for (const moveId of getExtraLearnsetMoves(pokemonId)) {
    result.add(moveId);
  }
  // Furie Dimension: in Hoopa's list, but only Hoopa Déchaîné can use it.
  for (const moveId of result) {
    const { requiresSpecies } = tacticalOverrides[moveId] ?? {};
    if (requiresSpecies !== undefined && requiresSpecies !== pokemonId) {
      result.delete(moveId);
    }
  }
  legalMovesByPokemonId.set(pokemonId, result);
  return result;
}

/** Ce qu'un maître des capacités apprend à ce Pokémon ou à ses préévolutions, et les attaques d'anciens jeux. */
export function getSpecialMoves(pokemonId: string): readonly string[] {
  const legal = getLegalMoves(pokemonId);
  const moves = new Set<string>();
  const visited = new Set<string>();
  let current: string | null = pokemonId;
  while (current !== null && !visited.has(current)) {
    visited.add(current);
    const reference = POKEMON_INDEX.get(current);
    for (const moveId of reference?.learnset.tutor ?? []) {
      moves.add(moveId);
    }
    current = reference?.evolvesFrom ?? null;
  }
  for (const moveId of getPastGameMoves(pokemonId)) {
    moves.add(moveId);
  }
  return [...moves].filter((moveId) => legal.has(moveId));
}

/** Les places d'un talent : celle qu'un Pokémon occupe le suit quand il évolue. */
export type AbilitySlot = "ability1" | "ability2" | "hidden";

/** Les talents d'une espèce par place, sans doublon. */
export function abilitySlotsOf(pokemonId: string): readonly (readonly [AbilitySlot, string])[] {
  const abilities = POKEMON_INDEX.get(pokemonId)?.abilities;
  const taken = new Set<string>();
  return (["ability1", "ability2", "hidden"] as const).flatMap((slot) => {
    const abilityId = abilities?.[slot];
    if (abilityId === undefined || abilityId === null || taken.has(abilityId)) {
      return [];
    }
    taken.add(abilityId);
    return [[slot, abilityId] as const];
  });
}

export function getLegalAbilities(pokemonId: string): readonly string[] {
  const reference = POKEMON_INDEX.get(pokemonId);
  if (reference === undefined) {
    return [];
  }
  const { ability1, ability2, hidden, special } = reference.abilities;
  return [ability1, ability2, hidden, special].filter(
    (abilityId) => abilityId !== null && abilityId !== undefined,
  );
}
