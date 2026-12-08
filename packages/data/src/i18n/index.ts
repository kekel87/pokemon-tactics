import { TRAINER_DEFINITION_PREFIX } from "../adventure/trainer-characters";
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
  return pokemonNames[language]?.[pokemonId] ?? pokemonNamesEn[pokemonId] ?? pokemonId;
}

/** Nom d'une unité sur la grille : son nom propre (dresseur de l'Aventure), sinon celui de l'espèce. */
export function getUnitName(
  unit: { readonly definitionId: string; readonly displayName?: string },
  language: string,
): string {
  return unit.displayName ?? getPokemonName(unit.definitionId, language);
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
export { getTypeName } from "./type-names";
