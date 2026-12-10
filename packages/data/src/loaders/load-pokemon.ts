import type { PokemonDefinition, PokemonType } from "@pokemon-tactic/core";
import type { HeldItemForm } from "../playable/held-item-form";
import type { PlayablePokemonEntry } from "../playable/playable-pokemon-entry";
import { getLegalMoves } from "../team/learnset-resolver";
import type { ReferencePokemon } from "./reference-types";

export interface LoadPokemonOptions {
  implementedMoveIds: ReadonlySet<string>;
  getOpSetMoveIds: (pokemonId: string) => string[];
}

export function loadPokemonFromReference(
  referenceData: ReferencePokemon[],
  entries: PlayablePokemonEntry[],
  options: LoadPokemonOptions,
): PokemonDefinition[] {
  const referenceById = new Map<string, ReferencePokemon>();
  for (const pokemon of referenceData) {
    referenceById.set(pokemon.id, pokemon);
  }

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

    const movepool = deriveMovepool(entry.id, options, entry.excludeMoves);
    const ability1 = ref.abilities.ability1;

    return {
      id: entry.id,
      dexNumber: ref.dexNumber,
      name: ref.names.en,
      types: ref.types as PokemonType[],
      baseStats: {
        hp: ref.baseStats.hp,
        attack: ref.baseStats.atk,
        defense: ref.baseStats.def,
        spAttack: ref.baseStats.spa,
        spDefense: ref.baseStats.spd,
        speed: ref.baseStats.spe,
      },
      weight: ref.weight,
      movepool,
      genderRatio: ref.genderRatio,
      ...(ability1 ? { abilityId: ability1 } : {}),
    };
  });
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
 * Definitions of the held-item forms (plan 260): the base species' definition (movepool, gender,
 * dex number, name) with the form's types, stats, weight and ability from the reference. Kept out of
 * the roster: no team builder or picker lists them, only battle setup resolves to them.
 */
export function loadHeldItemFormDefinitions(
  referenceData: ReferencePokemon[],
  baseDefinitions: readonly PokemonDefinition[],
  forms: readonly HeldItemForm[],
): PokemonDefinition[] {
  const definitions = new Map<string, PokemonDefinition>();
  for (const form of forms) {
    if (definitions.has(form.formId)) {
      continue;
    }
    const base = baseDefinitions.find((definition) => definition.id === form.speciesId);
    const reference = referenceData
      .find((pokemon) => pokemon.id === form.speciesId)
      ?.forms?.find((candidate) => candidate.id === form.formId);
    if (!base || !reference) {
      throw new Error(`Form "${form.formId}" of "${form.speciesId}" not found`);
    }
    const ability1 = reference.abilities.ability1;
    definitions.set(form.formId, {
      ...base,
      id: form.formId,
      types: reference.types as PokemonType[],
      baseStats: {
        hp: reference.baseStats.hp,
        attack: reference.baseStats.atk,
        defense: reference.baseStats.def,
        spAttack: reference.baseStats.spa,
        spDefense: reference.baseStats.spd,
        speed: reference.baseStats.spe,
      },
      weight: reference.weight,
      ...(ability1 ? { abilityId: ability1 } : {}),
    });
  }
  return [...definitions.values()];
}
