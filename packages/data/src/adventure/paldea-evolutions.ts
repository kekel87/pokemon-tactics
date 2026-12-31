import type { LevelEvolution } from "./johto-evolutions";

// Évolutions par niveau des Pokémon de Paldea (PokeAPI, pokemon_evolution.csv), avec les règles de
// `kanto-evolutions.ts`. Les pas faits hors de sa Ball et le niveau en multijoueur deviennent un niveau. Colossinge,
// Girafarig, Insolourdo et Scalproie, qui vivent aussi ailleurs, évoluent par un objet.
export const PALDEA_LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "sprigatito", to: "floragato", level: 16 },
  { from: "floragato", to: "meowscarada", level: 36 },
  { from: "fuecoco", to: "crocalor", level: 16 },
  { from: "crocalor", to: "skeledirge", level: 36 },
  { from: "quaxly", to: "quaxwell", level: 16 },
  { from: "quaxwell", to: "quaquaval", level: 36 },
  { from: "lechonk", to: "oinkologne", level: 18 },
  { from: "tarountula", to: "spidops", level: 15 },
  { from: "nymble", to: "lokix", level: 24 },
  { from: "pawmi", to: "pawmo", level: 18 },
  { from: "pawmo", to: "pawmot", level: 32 },
  { from: "tandemaus", to: "maushold", level: 25 },
  { from: "fidough", to: "dachsbun", level: 26 },
  { from: "smoliv", to: "dolliv", level: 25 },
  { from: "dolliv", to: "arboliva", level: 35 },
  { from: "nacli", to: "naclstack", level: 24 },
  { from: "naclstack", to: "garganacl", level: 38 },
  { from: "wattrel", to: "kilowattrel", level: 25 },
  { from: "tinkatink", to: "tinkatuff", level: 24 },
  { from: "tinkatuff", to: "tinkaton", level: 38 },
  { from: "wiglett", to: "wugtrio", level: 26 },
  { from: "finizen", to: "palafin", level: 38 },
  { from: "varoom", to: "revavroom", level: 40 },
  { from: "glimmet", to: "glimmora", level: 35 },
  { from: "greavard", to: "houndstone", level: 30 },
  { from: "frigibax", to: "arctibax", level: 35 },
  { from: "wooper-paldea", to: "clodsire", level: 20 },
  // Une armure ou l'autre dans le jeu : la personnalité décide.
  { from: "charcadet", to: "armarouge", level: 30, half: "low" },
  { from: "charcadet", to: "ceruledge", level: 30, half: "high" },
  // Mille pièces dans le jeu.
  { from: "gimmighoul-roaming", to: "gholdengo", level: 50 },
  { from: "arctibax", to: "baxcalibur", level: 54 },
];
