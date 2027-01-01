// Évolutions par niveau des Pokémon de Johto (PokeAPI, pokemon_evolution.csv), avec les règles de
// `kanto-evolutions.ts` : le bonheur devient un niveau.

import type { PokemonGender } from "@pokemon-tactic/core";
import type { PersonalityHalf } from "./evolution-personality";

export interface LevelEvolution {
  readonly from: string;
  readonly to: string;
  readonly level: number;
  /** Une branche sur deux, selon le Pokémon. */
  readonly half?: PersonalityHalf;
  /** Réservée à ce sexe. */
  readonly gender?: PokemonGender;
}

export const JOHTO_LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "chikorita", to: "bayleef", level: 16 },
  { from: "bayleef", to: "meganium", level: 32 },
  { from: "cyndaquil", to: "quilava", level: 14 },
  { from: "quilava", to: "typhlosion", level: 36 },
  { from: "totodile", to: "croconaw", level: 18 },
  { from: "croconaw", to: "feraligatr", level: 30 },
  { from: "sentret", to: "furret", level: 15 },
  { from: "hoothoot", to: "noctowl", level: 20 },
  { from: "ledyba", to: "ledian", level: 18 },
  { from: "spinarak", to: "ariados", level: 22 },
  { from: "chinchou", to: "lanturn", level: 27 },
  { from: "natu", to: "xatu", level: 25 },
  { from: "mareep", to: "flaaffy", level: 15 },
  { from: "flaaffy", to: "ampharos", level: 30 },
  { from: "marill", to: "azumarill", level: 18 },
  { from: "hoppip", to: "skiploom", level: 18 },
  { from: "skiploom", to: "jumpluff", level: 27 },
  { from: "wooper", to: "quagsire", level: 20 },
  { from: "pineco", to: "forretress", level: 31 },
  { from: "snubbull", to: "granbull", level: 23 },
  { from: "teddiursa", to: "ursaring", level: 30 },
  { from: "slugma", to: "magcargo", level: 38 },
  { from: "swinub", to: "piloswine", level: 33 },
  { from: "remoraid", to: "octillery", level: 25 },
  { from: "houndour", to: "houndoom", level: 24 },
  { from: "phanpy", to: "donphan", level: 25 },
  { from: "smoochum", to: "jynx", level: 30 },
  { from: "elekid", to: "electabuzz", level: 30 },
  { from: "magby", to: "magmar", level: 30 },
  { from: "larvitar", to: "pupitar", level: 30 },
  { from: "pupitar", to: "tyranitar", level: 55 },
  // Selon ses statistiques dans le jeu (Kicklee, Tygnon ou Kapoera) : celui de Johto ici.
  { from: "tyrogue", to: "hitmontop", level: 20 },
  // Bonheur dans le jeu : le niveau choisi pour Azurill, un bébé aussi.
  { from: "pichu", to: "pikachu", level: 10 },
  { from: "cleffa", to: "clefairy", level: 10 },
  { from: "igglybuff", to: "jigglypuff", level: 10 },
  // Bonheur dans le jeu : le niveau choisi pour Nosferalto.
  { from: "togepi", to: "togetic", level: 40 },
];
