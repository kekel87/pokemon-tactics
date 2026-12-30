import { type PokemonInstance, startingDefinitionId } from "@pokemon-tactic/core";
import { TRAINER_DEFINITION_PREFIX } from "../adventure/trainer-characters";
import { getSpeciesId, POKEMON_INDEX } from "../loaders/reference-index";
import { formLabel, playsUnlikeItsSpecies } from "./form-label";
import { localizedText } from "./localized-text";
import locationsEn from "./locations.en.json";
import locationsEs from "./locations.es.json";
import locationsFr from "./locations.fr.json";
import movesEn from "./moves.en.json";
import movesEs from "./moves.es.json";
import movesFr from "./moves.fr.json";
import pokemonNamesEnJson from "./pokemon-names.en.json";
import pokemonNamesEs from "./pokemon-names.es.json";
import pokemonNamesFr from "./pokemon-names.fr.json";

const moveNames: Record<string, Record<string, string>> = {
  fr: movesFr,
  en: movesEn,
  es: movesEs,
};

const pokemonNames: Record<string, Record<string, string>> = {
  fr: pokemonNamesFr,
  en: pokemonNamesEnJson,
  es: pokemonNamesEs,
};

const moveNamesEn: Record<string, string> = movesEn;
const pokemonNamesEn: Record<string, string> = pokemonNamesEnJson;

export function getMoveName(moveId: string, language: string): string {
  return moveNames[language]?.[moveId] ?? moveNamesEn[moveId] ?? moveId;
}

/** Le dresseur de l'Aventure sur la grille (`trainer-<sprite>`, plan 255) n'a pas de nom d'espèce. */
const TRAINER_LABEL: Record<string, string> = {
  fr: "Dresseur",
  en: "Trainer",
  es: "Entrenador",
};

export function getPokemonName(pokemonId: string, language: string): string {
  if (pokemonId.startsWith(TRAINER_DEFINITION_PREFIX)) {
    return TRAINER_LABEL[language] ?? TRAINER_LABEL.en ?? pokemonId;
  }
  // A form outside the roster (Giratina Originel, Arceus Feu) keeps its species' name.
  const nameId = pokemonId in pokemonNamesEn ? pokemonId : getSpeciesId(pokemonId);
  return pokemonNames[language]?.[nameId] ?? pokemonNamesEn[nameId] ?? nameId;
}

export interface PokemonNameParts {
  readonly species: string;
  /** The form's own name (`Forme d'Alola`); omitted for a species, and for a form that plays like it. */
  readonly form?: string;
}

/** A form's name in two pieces, for the narrow places its full name does not fit in. */
export function getPokemonNameParts(pokemonId: string, language: string): PokemonNameParts {
  const fullName = getPokemonName(pokemonId, language);
  const speciesNames = POKEMON_INDEX.get(getSpeciesId(pokemonId))?.names;
  const species = speciesNames ? localizedText(speciesNames, language) : fullName;
  if (species === fullName || !fullName.includes(species)) {
    return { species: fullName };
  }
  if (!playsUnlikeItsSpecies(pokemonId)) {
    return { species };
  }
  // English puts the form before the species (`Alolan Raichu`), French and Spanish after it.
  const addedName = fullName.replace(species, "").replace(/\s+/g, " ").trim();
  return { species, form: formLabel(pokemonId, addedName, language) };
}

/**
 * Nom d'une unité sur la grille : son nom propre (dresseur de l'Aventure), sinon celui de l'espèce,
 * sans la forme prise en combat.
 */
export function getUnitName(unit: PokemonInstance, language: string): string {
  return unit.displayName ?? getPokemonName(startingDefinitionId(unit), language);
}

const locationNames: Record<string, Record<string, string>> = {
  fr: locationsFr,
  en: locationsEn,
  es: locationsEs,
};

const locationNamesEn: Record<string, string> = locationsEn;

/** Nom officiel d'un lieu de la carte du monde (clé `WorldMapNode.name`). */
export function getLocationName(locationId: string, language: string): string {
  return locationNames[language]?.[locationId] ?? locationNamesEn[locationId] ?? locationId;
}

export { localizedText } from "./localized-text";
export { getTrainerName, getTrainerPeople } from "./trainer-names";
export { getTypeName } from "./type-names";
