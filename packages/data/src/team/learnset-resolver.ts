import { POKEMON_INDEX } from "../loaders/reference-index";
import { getOpSetsForPokemon } from "../op-sets/load-op-sets";
import { tacticalOverrides } from "../overrides/tactical";
import { getExtraLearnsetMoves } from "./learnset-extensions";

const legalMovesByPokemonId = new Map<string, ReadonlySet<string>>();
const speciesRootByPokemonId = new Map<string, string>();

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
  for (const opSet of getOpSetsForPokemon(pokemonId)) {
    for (const moveId of opSet.moveIds) {
      result.add(moveId);
    }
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

/**
 * The first stage of the family `pokemonId` belongs to, shared by all its forms: Feunard d'Alola,
 * Goupix d'Alola and Feunard all lead to Goupix, so a team takes only one of them.
 */
export function getSpeciesRoot(pokemonId: string): string {
  const cached = speciesRootByPokemonId.get(pokemonId);
  if (cached !== undefined) {
    return cached;
  }
  const visited = new Set<string>();
  let root = pokemonId;
  let reference = POKEMON_INDEX.get(root);
  while (reference !== undefined && !visited.has(root)) {
    visited.add(root);
    // A form without its own pre-evolution (Goupix d'Alola, Motisma Lavage) goes through its species.
    root = reference.evolvesFrom ?? reference.speciesId;
    reference = POKEMON_INDEX.get(root);
  }
  speciesRootByPokemonId.set(pokemonId, root);
  return root;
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
