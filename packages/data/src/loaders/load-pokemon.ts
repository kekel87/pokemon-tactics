import type { PokemonDefinition, PokemonType } from "@pokemon-tactic/core";
import type { PlayablePokemonEntry } from "../playable/playable-pokemon-entry";
import { getLegalMoves } from "../team/learnset-resolver";
import type { IndexedPokemon, PokemonIndex } from "./reference-index";

export interface LoadPokemonOptions {
  implementedMoveIds: ReadonlySet<string>;
  getOpSetMoveIds: (pokemonId: string) => string[];
}

export function loadPokemonFromReference(
  referenceById: PokemonIndex,
  entries: PlayablePokemonEntry[],
  options: LoadPokemonOptions,
): PokemonDefinition[] {
  return entries.map((entry) => {
    if (entry.custom) {
      return {
        id: entry.id,
        name: entry.custom.name,
        types: entry.custom.types,
        baseStats: entry.custom.baseStats,
        weight: entry.custom.weight,
        movepool: entry.custom.movepool,
        genderRatio: "genderless",
        ...(entry.custom.abilityId ? { abilityId: entry.custom.abilityId } : {}),
        ...(entry.custom.dexNumber === undefined ? {} : { dexNumber: entry.custom.dexNumber }),
      };
    }

    const ref = referenceById.get(entry.id);
    if (!ref) {
      throw new Error(`Pokemon "${entry.id}" not found in reference data`);
    }

    return {
      id: entry.id,
      dexNumber: ref.dexNumber,
      name: ref.names.en,
      ...combatProfile(ref),
      movepool: deriveMovepool(entry.id, options, entry.excludeMoves),
      genderRatio: ref.genderRatio,
    };
  });
}

/** What a form changes in battle: types, stats, weight and default ability. */
function combatProfile(
  reference: IndexedPokemon,
): Pick<PokemonDefinition, "types" | "baseStats" | "weight" | "abilityId"> {
  const { baseStats, abilities } = reference;
  return {
    types: reference.types as PokemonType[],
    baseStats: {
      hp: baseStats.hp,
      attack: baseStats.atk,
      defense: baseStats.def,
      spAttack: baseStats.spa,
      spDefense: baseStats.spd,
      speed: baseStats.spe,
    },
    weight: reference.weight,
    ...(abilities.ability1 ? { abilityId: abilities.ability1 } : {}),
  };
}

function deriveMovepool(
  pokemonId: string,
  options: LoadPokemonOptions,
  excludeMoves?: string[],
): string[] {
  const { implementedMoveIds, getOpSetMoveIds } = options;
  const excluded = new Set(excludeMoves ?? []);

  const ordered: string[] = [];
  const seen = new Set<string>();
  for (const moveId of getOpSetMoveIds(pokemonId)) {
    if (implementedMoveIds.has(moveId) && !seen.has(moveId) && !excluded.has(moveId)) {
      ordered.push(moveId);
      seen.add(moveId);
    }
  }

  for (const moveId of getLegalMoves(pokemonId)) {
    if (implementedMoveIds.has(moveId) && !seen.has(moveId) && !excluded.has(moveId)) {
      ordered.push(moveId);
      seen.add(moveId);
    }
  }

  return ordered;
}

/**
 * Definitions of the held-item and battle forms (plans 260 and 314): the base roster entry's definition (movepool, gender,
 * dex number, name) with the form's types, stats, weight and ability from the reference. Kept out of
 * the roster: no team builder or picker lists them, only battle setup resolves to them.
 */
export function loadFormDefinitions(
  referenceById: PokemonIndex,
  baseDefinitions: readonly PokemonDefinition[],
  forms: readonly { baseId: string; formId: string }[],
): PokemonDefinition[] {
  const definitions = new Map<string, PokemonDefinition>();
  for (const form of forms) {
    if (definitions.has(form.formId)) {
      continue;
    }
    const base = baseDefinitions.find((definition) => definition.id === form.baseId);
    const reference = referenceById.get(form.formId);
    if (!base || !reference || reference.speciesId !== referenceById.get(form.baseId)?.speciesId) {
      throw new Error(`Form "${form.formId}" of "${form.baseId}" not found`);
    }
    definitions.set(form.formId, { ...base, id: form.formId, ...combatProfile(reference) });
  }
  return [...definitions.values()];
}
