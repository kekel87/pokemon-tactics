import { PokemonGender } from "@pokemon-tactic/core";
import type { LevelEvolution } from "./johto-evolutions";

// Évolutions par niveau des Pokémon d'Alola (PokeAPI, pokemon_evolution.csv), formes d'Alola comprises, avec les règles
// de `kanto-evolutions.ts` ; l'heure, la version et les attaques connues tombent. Piclairon et Argouste ne sont pas dans le jeu :
// Picassaut passe tout droit à Bazoucan.
export const ALOLA_LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "rowlet", to: "dartrix", level: 17 },
  { from: "dartrix", to: "decidueye", level: 34 },
  { from: "litten", to: "torracat", level: 17 },
  { from: "torracat", to: "incineroar", level: 34 },
  { from: "popplio", to: "brionne", level: 17 },
  { from: "brionne", to: "primarina", level: 34 },
  { from: "pikipek", to: "toucannon", level: 28 },
  { from: "grubbin", to: "charjabug", level: 20 },
  { from: "cutiefly", to: "ribombee", level: 25 },
  { from: "rockruff", to: "lycanroc", level: 25 },
  { from: "mareanie", to: "toxapex", level: 38 },
  { from: "mudbray", to: "mudsdale", level: 30 },
  { from: "dewpider", to: "araquanid", level: 22 },
  { from: "fomantis", to: "lurantis", level: 34 },
  { from: "salandit", to: "salazzle", level: 33, gender: PokemonGender.Female },
  { from: "stufful", to: "bewear", level: 27 },
  { from: "bounsweet", to: "steenee", level: 18 },
  // Quand il connaît Écrasement dans le jeu : le niveau où il l'apprend.
  { from: "steenee", to: "tsareena", level: 28 },
  { from: "wimpod", to: "golisopod", level: 30 },
  { from: "sandygast", to: "palossand", level: 42 },
  // Bonheur dans le jeu : un niveau ici.
  { from: "type-null", to: "silvally", level: 50 },
  { from: "jangmo-o", to: "hakamo-o", level: 35 },
  { from: "hakamo-o", to: "kommo-o", level: 45 },
  { from: "cosmog", to: "cosmoem", level: 43 },
  // Selon la version dans le jeu : la personnalité décide.
  { from: "cosmoem", to: "solgaleo", level: 53, half: "low" },
  { from: "cosmoem", to: "lunala", level: 53, half: "high" },
  // Quand il connaît Dracochoc dans le jeu.
  { from: "poipole", to: "naganadel", level: 60 },
  { from: "rattata-alola", to: "raticate-alola", level: 20 },
  { from: "diglett-alola", to: "dugtrio-alola", level: 26 },
  { from: "meowth-alola", to: "persian-alola", level: 28 },
  { from: "geodude-alola", to: "graveler-alola", level: 25 },
  { from: "grimer-alola", to: "muk-alola", level: 38 },
];
