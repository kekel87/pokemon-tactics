import type { AdventureItemId } from "@pokemon-tactic/core";

/** Les rayons des Boutiques Pokémon, les mêmes d'une région à l'autre ; chaque trame dit où ils se vendent. */

/** Dans toutes les villes. */
export const SHOP_ITEMS = [
  "poke-ball",
  "potion",
  "antidote",
  "paralyze-heal",
  "burn-heal",
  "ice-heal",
  "awakening",
  "super-potion",
  "great-ball",
  "repel",
  "honey",
] as const satisfies readonly AdventureItemId[];

/** Dans les villes de la fin de l'aventure. */
export const LATE_ITEMS = [
  "ultra-ball",
  "hyper-potion",
  "full-heal",
  "super-repel",
  "max-repel",
] as const satisfies readonly AdventureItemId[];

/** Les pierres et le Fil de Liaison, au Centre Commercial. */
export const EVOLUTION_ITEMS = [
  "fire-stone",
  "thunder-stone",
  "water-stone",
  "leaf-stone",
  "moon-stone",
  "sun-stone",
  "shiny-stone",
  "dusk-stone",
  "dawn-stone",
  "ice-stone",
  "linking-cord",
] as const satisfies readonly AdventureItemId[];
