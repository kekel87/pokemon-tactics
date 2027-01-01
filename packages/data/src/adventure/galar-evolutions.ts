import { PokemonGender } from "@pokemon-tactic/core";
import type { LevelEvolution } from "./johto-evolutions";

// Évolutions par niveau des Pokémon de Galar (PokeAPI, pokemon_evolution.csv), formes de Galar comprises, avec les
// règles de `kanto-evolutions.ts` ; l'heure et l'attaque connue tombent. Les conditions étranges du jeu (coups
// critiques, dégâts subis, bonheur) deviennent un niveau. M. Glaquette et Monthracite ne sont pas dans le jeu.
export const GALAR_LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "grookey", to: "thwackey", level: 16 },
  { from: "thwackey", to: "rillaboom", level: 35 },
  { from: "scorbunny", to: "raboot", level: 16 },
  { from: "raboot", to: "cinderace", level: 35 },
  { from: "sobble", to: "drizzile", level: 16 },
  { from: "drizzile", to: "inteleon", level: 35 },
  { from: "skwovet", to: "greedent", level: 24 },
  { from: "rookidee", to: "corvisquire", level: 18 },
  { from: "corvisquire", to: "corviknight", level: 38 },
  { from: "blipbug", to: "dottler", level: 10 },
  { from: "dottler", to: "orbeetle", level: 30 },
  { from: "nickit", to: "thievul", level: 18 },
  { from: "gossifleur", to: "eldegoss", level: 20 },
  { from: "wooloo", to: "dubwool", level: 24 },
  { from: "chewtle", to: "drednaw", level: 22 },
  { from: "yamper", to: "boltund", level: 25 },
  { from: "rolycoly", to: "carkol", level: 18 },
  { from: "silicobra", to: "sandaconda", level: 36 },
  { from: "arrokuda", to: "barraskewda", level: 26 },
  // Selon la nature dans le jeu : la personnalité décide.
  { from: "toxel", to: "toxtricity", level: 30, half: "low" },
  { from: "toxel", to: "toxtricity-low-key", level: 30, half: "high" },
  { from: "sizzlipede", to: "centiskorch", level: 28 },
  { from: "clobbopus", to: "grapploct", level: 35 },
  { from: "hatenna", to: "hattrem", level: 32 },
  { from: "hattrem", to: "hatterene", level: 42 },
  { from: "impidimp", to: "morgrem", level: 32 },
  { from: "morgrem", to: "grimmsnarl", level: 42 },
  { from: "snom", to: "frosmoth", level: 30 },
  { from: "cufant", to: "copperajah", level: 34 },
  { from: "dreepy", to: "drakloak", level: 50 },
  { from: "drakloak", to: "dragapult", level: 60 },
  { from: "zigzagoon-galar", to: "linoone-galar", level: 20 },
  // Un bracelet et une couronne dans le jeu : les règles du Ramoloss de Kanto.
  { from: "slowpoke-galar", to: "slowbro-galar", level: 37 },
  { from: "linoone-galar", to: "obstagoon", level: 35 },
  { from: "meowth-galar", to: "perrserker", level: 28 },
  { from: "ponyta-galar", to: "rapidash-galar", level: 40 },
  { from: "farfetch-d-galar", to: "sirfetch-d", level: 35 },
  { from: "corsola-galar", to: "cursola", level: 38 },
  { from: "yamask-galar", to: "runerigus", level: 34 },
  // Une tour ou l'autre dans le jeu : la personnalité décide.
  { from: "kubfu", to: "urshifu", level: 50, half: "low" },
  { from: "kubfu", to: "urshifu-rapid-strike", level: 50, half: "high" },
  // Les dégâts de recul encaissés, dans le jeu.
  { from: "basculin-white-striped", to: "basculegion", level: 40, gender: PokemonGender.Male },
  { from: "basculin-white-striped", to: "basculegion-f", level: 40, gender: PokemonGender.Female },
];
