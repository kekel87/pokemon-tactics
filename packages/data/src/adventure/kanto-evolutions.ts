// Évolutions de l'Aventure : les 151 premiers Pokémon (Rouge Feu, pret/pokefirered, evolution.h), adaptées à
// l'Aventure (décision de l'humain du 2026-12-08) : pas d'évolution « bizarre ». L'échange passe par
// le Fil de Liaison, le bonheur devient un niveau. Cibles limitées aux générations 1 et 2.

import type { PokemonGender } from "@pokemon-tactic/core";
import { ALOLA_LEVEL_EVOLUTIONS } from "./alola-evolutions";
import { type PersonalityHalf, suitsPersonality } from "./evolution-personality";
import { GALAR_LEVEL_EVOLUTIONS } from "./galar-evolutions";
import { HOENN_LEVEL_EVOLUTIONS } from "./hoenn-evolutions";
import { JOHTO_LEVEL_EVOLUTIONS, type LevelEvolution } from "./johto-evolutions";
import { KALOS_LEVEL_EVOLUTIONS } from "./kalos-evolutions";
import { PALDEA_LEVEL_EVOLUTIONS } from "./paldea-evolutions";
import { SINNOH_LEVEL_EVOLUTIONS } from "./sinnoh-evolutions";
import { UNOVA_LEVEL_EVOLUTIONS } from "./unova-evolutions";

export const LEVEL_EVOLUTIONS: readonly LevelEvolution[] = [
  { from: "bulbasaur", to: "ivysaur", level: 16 },
  { from: "ivysaur", to: "venusaur", level: 32 },
  { from: "charmander", to: "charmeleon", level: 16 },
  { from: "charmeleon", to: "charizard", level: 36 },
  { from: "squirtle", to: "wartortle", level: 16 },
  { from: "wartortle", to: "blastoise", level: 36 },
  { from: "caterpie", to: "metapod", level: 7 },
  { from: "metapod", to: "butterfree", level: 10 },
  { from: "weedle", to: "kakuna", level: 7 },
  { from: "kakuna", to: "beedrill", level: 10 },
  { from: "pidgey", to: "pidgeotto", level: 18 },
  { from: "pidgeotto", to: "pidgeot", level: 36 },
  { from: "rattata", to: "raticate", level: 20 },
  { from: "spearow", to: "fearow", level: 20 },
  { from: "ekans", to: "arbok", level: 22 },
  { from: "sandshrew", to: "sandslash", level: 22 },
  { from: "nidoran-f", to: "nidorina", level: 16 },
  { from: "nidoran-m", to: "nidorino", level: 16 },
  { from: "zubat", to: "golbat", level: 22 },
  { from: "oddish", to: "gloom", level: 21 },
  { from: "paras", to: "parasect", level: 24 },
  { from: "venonat", to: "venomoth", level: 31 },
  { from: "diglett", to: "dugtrio", level: 26 },
  { from: "meowth", to: "persian", level: 28 },
  { from: "psyduck", to: "golduck", level: 33 },
  { from: "mankey", to: "primeape", level: 28 },
  { from: "poliwag", to: "poliwhirl", level: 25 },
  { from: "abra", to: "kadabra", level: 16 },
  { from: "machop", to: "machoke", level: 28 },
  { from: "bellsprout", to: "weepinbell", level: 21 },
  { from: "tentacool", to: "tentacruel", level: 30 },
  { from: "geodude", to: "graveler", level: 25 },
  { from: "ponyta", to: "rapidash", level: 40 },
  { from: "slowpoke", to: "slowbro", level: 37 },
  { from: "magnemite", to: "magneton", level: 30 },
  { from: "doduo", to: "dodrio", level: 31 },
  { from: "seel", to: "dewgong", level: 34 },
  { from: "grimer", to: "muk", level: 38 },
  { from: "gastly", to: "haunter", level: 25 },
  { from: "drowzee", to: "hypno", level: 26 },
  { from: "krabby", to: "kingler", level: 28 },
  { from: "voltorb", to: "electrode", level: 30 },
  { from: "cubone", to: "marowak", level: 28 },
  { from: "koffing", to: "weezing", level: 35 },
  { from: "rhyhorn", to: "rhydon", level: 42 },
  { from: "horsea", to: "seadra", level: 32 },
  { from: "goldeen", to: "seaking", level: 33 },
  { from: "magikarp", to: "gyarados", level: 20 },
  { from: "omanyte", to: "omastar", level: 40 },
  { from: "kabuto", to: "kabutops", level: 40 },
  { from: "dratini", to: "dragonair", level: 30 },
  { from: "dragonair", to: "dragonite", level: 55 },
  // Bonheur dans le jeu : un niveau ici (niveau choisi, à valider par l'humain).
  { from: "golbat", to: "crobat", level: 40 },
  { from: "chansey", to: "blissey", level: 40 },
  ...JOHTO_LEVEL_EVOLUTIONS,
  ...HOENN_LEVEL_EVOLUTIONS,
  ...SINNOH_LEVEL_EVOLUTIONS,
  ...UNOVA_LEVEL_EVOLUTIONS,
  ...KALOS_LEVEL_EVOLUTIONS,
  ...ALOLA_LEVEL_EVOLUTIONS,
  ...GALAR_LEVEL_EVOLUTIONS,
  ...PALDEA_LEVEL_EVOLUTIONS,
];

/** Ce qui décide de son évolution ; sans `personality`, la moitié basse, sans `gender`, aucune branche d'un sexe. */
export interface EvolvingPokemon {
  readonly species: string;
  readonly personality?: number;
  readonly gender?: PokemonGender;
}

export interface ItemEvolution {
  readonly from: string;
  readonly to: string;
  /** Id d'un objet du sac de l'Aventure (`AdventureItemId`). */
  readonly item: string;
  readonly half?: PersonalityHalf;
}

export const ITEM_EVOLUTIONS: readonly ItemEvolution[] = [
  { from: "capsakid", to: "scovillain", item: "fire-stone" },
  { from: "tadbulb", to: "bellibolt", item: "thunder-stone" },
  { from: "pikachu", to: "raichu", item: "thunder-stone" },
  { from: "nidorina", to: "nidoqueen", item: "moon-stone" },
  { from: "nidorino", to: "nidoking", item: "moon-stone" },
  { from: "clefairy", to: "clefable", item: "moon-stone" },
  { from: "jigglypuff", to: "wigglytuff", item: "moon-stone" },
  { from: "vulpix", to: "ninetales", item: "fire-stone" },
  { from: "growlithe", to: "arcanine", item: "fire-stone" },
  { from: "gloom", to: "vileplume", item: "leaf-stone" },
  { from: "weepinbell", to: "victreebel", item: "leaf-stone" },
  { from: "exeggcute", to: "exeggutor", item: "leaf-stone" },
  { from: "poliwhirl", to: "poliwrath", item: "water-stone" },
  { from: "shellder", to: "cloyster", item: "water-stone" },
  { from: "staryu", to: "starmie", item: "water-stone" },
  { from: "eevee", to: "vaporeon", item: "water-stone" },
  { from: "eevee", to: "jolteon", item: "thunder-stone" },
  { from: "eevee", to: "flareon", item: "fire-stone" },
  { from: "lombre", to: "ludicolo", item: "water-stone" },
  { from: "nuzleaf", to: "shiftry", item: "leaf-stone" },
  { from: "skitty", to: "delcatty", item: "moon-stone" },
  // Par échange dans le jeu, avec ou sans objet tenu.
  { from: "kadabra", to: "alakazam", item: "linking-cord" },
  { from: "machoke", to: "machamp", item: "linking-cord" },
  { from: "graveler", to: "golem", item: "linking-cord" },
  { from: "haunter", to: "gengar", item: "linking-cord" },
  { from: "poliwhirl", to: "politoed", item: "linking-cord" },
  { from: "slowpoke", to: "slowking", item: "linking-cord" },
  { from: "onix", to: "steelix", item: "linking-cord" },
  { from: "seadra", to: "kingdra", item: "linking-cord" },
  { from: "scyther", to: "scizor", item: "linking-cord" },
  { from: "porygon", to: "porygon2", item: "linking-cord" },
  { from: "boldore", to: "gigalith", item: "linking-cord" },
  { from: "gurdurr", to: "conkeldurr", item: "linking-cord" },
  // Tenus en échange dans le jeu : Sachet Senteur et Chantibonbon.
  { from: "spritzee", to: "aromatisse", item: "linking-cord" },
  { from: "swirlix", to: "slurpuff", item: "linking-cord" },
  { from: "phantump", to: "trevenant", item: "linking-cord" },
  { from: "pumpkaboo", to: "gourgeist", item: "linking-cord" },
  { from: "graveler-alola", to: "golem-alola", item: "linking-cord" },
  // Par lieu dans Soleil, par cette pierre ensuite.
  { from: "charjabug", to: "vikavolt", item: "thunder-stone" },
  { from: "karrablast", to: "escavalier", item: "linking-cord" },
  { from: "pansage", to: "simisage", item: "leaf-stone" },
  { from: "munna", to: "musharna", item: "moon-stone" },
  { from: "eelektrik", to: "eelektross", item: "thunder-stone" },
  // Beauté dans Émeraude, échange avec la Bel'Écaille ensuite.
  { from: "feebas", to: "milotic", item: "linking-cord" },
  // Deux objets tenus dans le jeu (Dent Océan, Écaille Océan), un seul fil ici : la personnalité décide.
  { from: "clamperl", to: "huntail", item: "linking-cord", half: "low" },
  { from: "clamperl", to: "gorebyss", item: "linking-cord", half: "high" },
  // Deux pommes dans le jeu, une seule pierre ici ; une théière et une sucrerie, la Pierre Lune.
  { from: "applin", to: "flapple", item: "leaf-stone", half: "low" },
  { from: "applin", to: "appletun", item: "leaf-stone", half: "high" },
  { from: "sinistea", to: "polteageist", item: "moon-stone" },
  { from: "milcery", to: "alcremie", item: "moon-stone" },
];

/** L'évolution qu'un objet déclenche sur ce Pokémon, s'il en déclenche une. */
export function itemEvolutionOf(pokemon: EvolvingPokemon, item: string): ItemEvolution | undefined {
  return ITEM_EVOLUTIONS.find(
    ({ from, item: needed, half }) =>
      from === pokemon.species &&
      needed === item &&
      suitsPersonality(half, pokemon.personality ?? 0),
  );
}

/** L'évolution que ce Pokémon atteint à `level`. */
export function levelEvolutionOf(
  pokemon: EvolvingPokemon,
  level: number,
): LevelEvolution | undefined {
  return LEVEL_EVOLUTIONS.find(
    (entry) =>
      entry.from === pokemon.species &&
      level >= entry.level &&
      (entry.gender === undefined || entry.gender === pokemon.gender) &&
      suitsPersonality(entry.half, pokemon.personality ?? 0),
  );
}

/** Cette espèce évolue-t-elle selon la personnalité ? */
export function hasPersonality(species: string): boolean {
  return [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS].some(
    ({ from, half }) => from === species && half !== undefined,
  );
}
