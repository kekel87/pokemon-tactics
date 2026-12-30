// Rencontres sauvages de Kanto (herbe, grottes et eau), version Rouge Feu.
// Source : pret/pokefirered, src/data/wild_encounters.json. Le poids est la part des 12 créneaux (en %).

import type { WildEncounterSlot } from "./wild-encounter";

const ROUTE_1_1: readonly WildEncounterSlot[] = [
  { species: "pidgey", minLevel: 2, maxLevel: 5, weight: 50 },
  { species: "rattata", minLevel: 2, maxLevel: 4, weight: 50 },
];

const ROUTE_2_1: readonly WildEncounterSlot[] = [
  { species: "rattata", minLevel: 2, maxLevel: 5, weight: 45 },
  { species: "pidgey", minLevel: 2, maxLevel: 5, weight: 45 },
  { species: "caterpie", minLevel: 4, maxLevel: 5, weight: 5 },
  { species: "weedle", minLevel: 4, maxLevel: 5, weight: 5 },
];

const ROUTE_22_1: readonly WildEncounterSlot[] = [
  { species: "rattata", minLevel: 2, maxLevel: 5, weight: 45 },
  { species: "mankey", minLevel: 2, maxLevel: 5, weight: 45 },
  { species: "spearow", minLevel: 3, maxLevel: 5, weight: 10 },
];

const ROUTE_3_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 6, maxLevel: 8, weight: 35 },
  { species: "pidgey", minLevel: 6, maxLevel: 7, weight: 30 },
  { species: "mankey", minLevel: 7, maxLevel: 7, weight: 10 },
  { species: "nidoran-m", minLevel: 6, maxLevel: 7, weight: 14 },
  { species: "jigglypuff", minLevel: 3, maxLevel: 7, weight: 10 },
  { species: "nidoran-f", minLevel: 6, maxLevel: 6, weight: 1 },
];

const ROUTE_4_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 8, maxLevel: 12, weight: 35 },
  { species: "rattata", minLevel: 8, maxLevel: 12, weight: 35 },
  { species: "ekans", minLevel: 6, maxLevel: 12, weight: 25 },
  { species: "mankey", minLevel: 10, maxLevel: 12, weight: 5 },
];

const ROUTE_24_1: readonly WildEncounterSlot[] = [
  { species: "weedle", minLevel: 7, maxLevel: 7, weight: 20 },
  { species: "caterpie", minLevel: 7, maxLevel: 7, weight: 20 },
  { species: "pidgey", minLevel: 11, maxLevel: 13, weight: 15 },
  { species: "oddish", minLevel: 12, maxLevel: 14, weight: 25 },
  { species: "abra", minLevel: 8, maxLevel: 12, weight: 15 },
  { species: "kakuna", minLevel: 8, maxLevel: 8, weight: 4 },
  { species: "metapod", minLevel: 8, maxLevel: 8, weight: 1 },
];

const ROUTE_25_1: readonly WildEncounterSlot[] = [
  { species: "weedle", minLevel: 8, maxLevel: 8, weight: 20 },
  { species: "caterpie", minLevel: 8, maxLevel: 8, weight: 20 },
  { species: "pidgey", minLevel: 11, maxLevel: 13, weight: 15 },
  { species: "oddish", minLevel: 12, maxLevel: 14, weight: 25 },
  { species: "abra", minLevel: 9, maxLevel: 13, weight: 15 },
  { species: "kakuna", minLevel: 9, maxLevel: 9, weight: 4 },
  { species: "metapod", minLevel: 9, maxLevel: 9, weight: 1 },
];

const VIRIDIAN_FOREST_SOUTH: readonly WildEncounterSlot[] = [
  { species: "caterpie", minLevel: 3, maxLevel: 5, weight: 40 },
  { species: "weedle", minLevel: 3, maxLevel: 5, weight: 40 },
  { species: "metapod", minLevel: 5, maxLevel: 5, weight: 5 },
  { species: "kakuna", minLevel: 4, maxLevel: 6, weight: 10 },
  { species: "pikachu", minLevel: 3, maxLevel: 5, weight: 5 },
];

const ROUTE_5_1: readonly WildEncounterSlot[] = [
  { species: "meowth", minLevel: 10, maxLevel: 16, weight: 35 },
  { species: "pidgey", minLevel: 13, maxLevel: 16, weight: 40 },
  { species: "oddish", minLevel: 13, maxLevel: 16, weight: 25 },
];

const ROUTE_7_1: readonly WildEncounterSlot[] = [
  { species: "pidgey", minLevel: 19, maxLevel: 22, weight: 30 },
  { species: "meowth", minLevel: 17, maxLevel: 20, weight: 40 },
  { species: "oddish", minLevel: 19, maxLevel: 22, weight: 20 },
  { species: "growlithe", minLevel: 18, maxLevel: 20, weight: 10 },
];

const ROUTE_8_1: readonly WildEncounterSlot[] = [
  { species: "pidgey", minLevel: 18, maxLevel: 20, weight: 30 },
  { species: "meowth", minLevel: 18, maxLevel: 20, weight: 30 },
  { species: "growlithe", minLevel: 15, maxLevel: 18, weight: 20 },
  { species: "ekans", minLevel: 17, maxLevel: 19, weight: 20 },
];

const ROUTE_9_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 13, maxLevel: 17, weight: 35 },
  { species: "rattata", minLevel: 14, maxLevel: 17, weight: 40 },
  { species: "ekans", minLevel: 11, maxLevel: 17, weight: 25 },
];

const ROUTE_11_1: readonly WildEncounterSlot[] = [
  { species: "ekans", minLevel: 12, maxLevel: 15, weight: 40 },
  { species: "spearow", minLevel: 13, maxLevel: 17, weight: 35 },
  { species: "drowzee", minLevel: 11, maxLevel: 15, weight: 25 },
];

const ROUTE_12_1: readonly WildEncounterSlot[] = [
  { species: "oddish", minLevel: 22, maxLevel: 26, weight: 35 },
  { species: "venonat", minLevel: 24, maxLevel: 26, weight: 30 },
  { species: "pidgey", minLevel: 23, maxLevel: 27, weight: 30 },
  { species: "gloom", minLevel: 28, maxLevel: 30, weight: 5 },
];

const ROUTE_13_1: readonly WildEncounterSlot[] = [
  { species: "oddish", minLevel: 22, maxLevel: 26, weight: 35 },
  { species: "venonat", minLevel: 24, maxLevel: 26, weight: 30 },
  { species: "pidgey", minLevel: 25, maxLevel: 27, weight: 20 },
  { species: "ditto", minLevel: 25, maxLevel: 25, weight: 5 },
  { species: "pidgeotto", minLevel: 29, maxLevel: 29, weight: 5 },
  { species: "gloom", minLevel: 28, maxLevel: 30, weight: 5 },
];

const ROUTE_14_1: readonly WildEncounterSlot[] = [
  { species: "oddish", minLevel: 22, maxLevel: 26, weight: 35 },
  { species: "venonat", minLevel: 24, maxLevel: 26, weight: 30 },
  { species: "ditto", minLevel: 23, maxLevel: 23, weight: 15 },
  { species: "pidgey", minLevel: 27, maxLevel: 27, weight: 10 },
  { species: "gloom", minLevel: 30, maxLevel: 30, weight: 5 },
  { species: "pidgeotto", minLevel: 29, maxLevel: 29, weight: 5 },
];

const ROUTE_16_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 20, maxLevel: 22, weight: 30 },
  { species: "doduo", minLevel: 18, maxLevel: 22, weight: 35 },
  { species: "rattata", minLevel: 18, maxLevel: 22, weight: 30 },
  { species: "raticate", minLevel: 23, maxLevel: 25, weight: 5 },
];

const ROUTE_17_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 20, maxLevel: 22, weight: 30 },
  { species: "doduo", minLevel: 24, maxLevel: 28, weight: 35 },
  { species: "raticate", minLevel: 25, maxLevel: 29, weight: 25 },
  { species: "rattata", minLevel: 22, maxLevel: 22, weight: 5 },
  { species: "fearow", minLevel: 25, maxLevel: 27, weight: 5 },
];

const ROUTE_18_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 20, maxLevel: 22, weight: 30 },
  { species: "doduo", minLevel: 24, maxLevel: 28, weight: 35 },
  { species: "raticate", minLevel: 25, maxLevel: 29, weight: 15 },
  { species: "fearow", minLevel: 25, maxLevel: 29, weight: 15 },
  { species: "rattata", minLevel: 22, maxLevel: 22, weight: 5 },
];

const ROUTE_23_1: readonly WildEncounterSlot[] = [
  { species: "mankey", minLevel: 32, maxLevel: 34, weight: 30 },
  { species: "fearow", minLevel: 40, maxLevel: 44, weight: 25 },
  { species: "spearow", minLevel: 32, maxLevel: 34, weight: 15 },
  { species: "ekans", minLevel: 32, maxLevel: 34, weight: 20 },
  { species: "primeape", minLevel: 42, maxLevel: 42, weight: 5 },
  { species: "arbok", minLevel: 44, maxLevel: 44, weight: 5 },
];

const ROUTE_19_1: readonly WildEncounterSlot[] = [
  { species: "tentacool", minLevel: 5, maxLevel: 40, weight: 100 },
];

const ROCK_TUNNEL_NORTH: readonly WildEncounterSlot[] = [
  { species: "zubat", minLevel: 15, maxLevel: 16, weight: 30 },
  { species: "geodude", minLevel: 15, maxLevel: 17, weight: 35 },
  { species: "mankey", minLevel: 16, maxLevel: 17, weight: 15 },
  { species: "machop", minLevel: 16, maxLevel: 17, weight: 15 },
  { species: "onix", minLevel: 13, maxLevel: 15, weight: 5 },
];

const VICTORY_ROAD_SOUTH: readonly WildEncounterSlot[] = [
  { species: "machop", minLevel: 32, maxLevel: 32, weight: 20 },
  { species: "geodude", minLevel: 32, maxLevel: 32, weight: 20 },
  { species: "onix", minLevel: 40, maxLevel: 46, weight: 30 },
  { species: "zubat", minLevel: 32, maxLevel: 32, weight: 10 },
  { species: "arbok", minLevel: 44, maxLevel: 44, weight: 5 },
  { species: "golbat", minLevel: 44, maxLevel: 44, weight: 5 },
  { species: "marowak", minLevel: 44, maxLevel: 46, weight: 5 },
  { species: "machoke", minLevel: 44, maxLevel: 46, weight: 5 },
];

const DIGLETTS_CAVE_ROUTE_2: readonly WildEncounterSlot[] = [
  { species: "diglett", minLevel: 15, maxLevel: 22, weight: 95 },
  { species: "dugtrio", minLevel: 29, maxLevel: 31, weight: 5 },
];

export const KANTO_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
  "route-1-1": ROUTE_1_1,
  "route-1-2": ROUTE_1_1,
  "route-2-1": ROUTE_2_1,
  "route-2-2": ROUTE_2_1,
  "route-22-1": ROUTE_22_1,
  "route-22-2": ROUTE_22_1,
  "route-3-1": ROUTE_3_1,
  "route-3-2": ROUTE_3_1,
  "route-3-3": ROUTE_3_1,
  "route-3-4": ROUTE_3_1,
  "route-4-1": ROUTE_4_1,
  "route-4-2": ROUTE_4_1,
  "route-4-3": ROUTE_4_1,
  "route-4-4": ROUTE_4_1,
  "route-4-5": ROUTE_4_1,
  "route-24-1": ROUTE_24_1,
  "route-24-2": ROUTE_24_1,
  "route-25-1": ROUTE_25_1,
  "route-25-2": ROUTE_25_1,
  "viridian-forest-south": VIRIDIAN_FOREST_SOUTH,
  "viridian-forest-2": VIRIDIAN_FOREST_SOUTH,
  "viridian-forest-north": VIRIDIAN_FOREST_SOUTH,
  "mt-moon-west": [
    { species: "zubat", minLevel: 7, maxLevel: 10, weight: 69 },
    { species: "geodude", minLevel: 7, maxLevel: 9, weight: 25 },
    { species: "paras", minLevel: 8, maxLevel: 8, weight: 5 },
    { species: "clefairy", minLevel: 8, maxLevel: 8, weight: 1 },
  ],
  "mt-moon-2": [{ species: "paras", minLevel: 5, maxLevel: 10, weight: 100 }],
  "mt-moon-east": [
    { species: "zubat", minLevel: 8, maxLevel: 11, weight: 49 },
    { species: "geodude", minLevel: 9, maxLevel: 10, weight: 30 },
    { species: "paras", minLevel: 10, maxLevel: 12, weight: 15 },
    { species: "clefairy", minLevel: 10, maxLevel: 12, weight: 6 },
  ],
  "route-5-1": ROUTE_5_1,
  "route-5-2": ROUTE_5_1,
  "route-6-1": ROUTE_5_1,
  "route-6-2": ROUTE_5_1,
  "route-7-1": ROUTE_7_1,
  "route-7-2": ROUTE_7_1,
  "route-8-1": ROUTE_8_1,
  "route-8-2": ROUTE_8_1,
  "route-8-3": ROUTE_8_1,
  "route-9-1": ROUTE_9_1,
  "route-9-2": ROUTE_9_1,
  "route-9-3": ROUTE_9_1,
  "route-11-1": ROUTE_11_1,
  "route-11-2": ROUTE_11_1,
  "route-11-3": ROUTE_11_1,
  "route-12-1": ROUTE_12_1,
  "route-12-2": ROUTE_12_1,
  "route-12-3": ROUTE_12_1,
  "route-12-4": ROUTE_12_1,
  "route-12-5": ROUTE_12_1,
  "route-13-1": ROUTE_13_1,
  "route-13-2": ROUTE_13_1,
  "route-14-1": ROUTE_14_1,
  "route-14-2": ROUTE_14_1,
  "route-15-1": ROUTE_13_1,
  "route-15-2": ROUTE_13_1,
  "route-16-1": ROUTE_16_1,
  "route-16-2": ROUTE_16_1,
  "route-16-3": ROUTE_16_1,
  "route-16-4": ROUTE_16_1,
  "route-17-1": ROUTE_17_1,
  "route-17-2": ROUTE_17_1,
  "route-17-3": ROUTE_17_1,
  "route-17-4": ROUTE_17_1,
  "route-17-5": ROUTE_17_1,
  "route-18-1": ROUTE_18_1,
  "route-18-2": ROUTE_18_1,
  "route-18-3": ROUTE_18_1,
  "route-18-4": ROUTE_18_1,
  "route-18-5": ROUTE_18_1,
  "route-10-2": [
    { species: "spearow", minLevel: 13, maxLevel: 17, weight: 35 },
    { species: "voltorb", minLevel: 14, maxLevel: 17, weight: 40 },
    { species: "ekans", minLevel: 11, maxLevel: 17, weight: 25 },
  ],
  "route-23-1": ROUTE_23_1,
  "route-23-2": ROUTE_23_1,
  "route-23-3": ROUTE_23_1,
  "route-19-1": ROUTE_19_1,
  "route-19-2": ROUTE_19_1,
  "route-20-1": ROUTE_19_1,
  "route-20-2": ROUTE_19_1,
  "route-20-3": ROUTE_19_1,
  "route-20-5": ROUTE_19_1,
  "route-20-6": ROUTE_19_1,
  "route-21-1": ROUTE_19_1,
  "route-21-2": ROUTE_19_1,
  "rock-tunnel-north": ROCK_TUNNEL_NORTH,
  "rock-tunnel-2": [
    { species: "zubat", minLevel: 15, maxLevel: 16, weight: 30 },
    { species: "geodude", minLevel: 15, maxLevel: 17, weight: 35 },
    { species: "mankey", minLevel: 16, maxLevel: 17, weight: 15 },
    { species: "machop", minLevel: 17, maxLevel: 17, weight: 10 },
    { species: "onix", minLevel: 13, maxLevel: 17, weight: 10 },
  ],
  "rock-tunnel-south": ROCK_TUNNEL_NORTH,
  "victory-road-south": VICTORY_ROAD_SOUTH,
  "victory-road-2": [
    { species: "machop", minLevel: 34, maxLevel: 34, weight: 20 },
    { species: "geodude", minLevel: 34, maxLevel: 34, weight: 20 },
    { species: "primeape", minLevel: 42, maxLevel: 42, weight: 10 },
    { species: "onix", minLevel: 45, maxLevel: 48, weight: 20 },
    { species: "zubat", minLevel: 34, maxLevel: 34, weight: 10 },
    { species: "arbok", minLevel: 46, maxLevel: 46, weight: 5 },
    { species: "golbat", minLevel: 46, maxLevel: 46, weight: 5 },
    { species: "marowak", minLevel: 46, maxLevel: 48, weight: 5 },
    { species: "machoke", minLevel: 46, maxLevel: 48, weight: 5 },
  ],
  "victory-road-north": VICTORY_ROAD_SOUTH,
  "seafoam-islands-east": [
    { species: "psyduck", minLevel: 26, maxLevel: 33, weight: 55 },
    { species: "zubat", minLevel: 22, maxLevel: 26, weight: 34 },
    { species: "golbat", minLevel: 26, maxLevel: 30, weight: 11 },
  ],
  "seafoam-islands-2": [
    { species: "psyduck", minLevel: 29, maxLevel: 31, weight: 40 },
    { species: "seel", minLevel: 28, maxLevel: 28, weight: 10 },
    { species: "zubat", minLevel: 22, maxLevel: 26, weight: 34 },
    { species: "golbat", minLevel: 26, maxLevel: 30, weight: 11 },
    { species: "golduck", minLevel: 33, maxLevel: 35, weight: 5 },
  ],
  "seafoam-islands-3": [
    { species: "psyduck", minLevel: 30, maxLevel: 32, weight: 40 },
    { species: "seel", minLevel: 30, maxLevel: 32, weight: 20 },
    { species: "zubat", minLevel: 22, maxLevel: 24, weight: 20 },
    { species: "golbat", minLevel: 26, maxLevel: 30, weight: 10 },
    { species: "golduck", minLevel: 32, maxLevel: 34, weight: 10 },
  ],
  "seafoam-islands-4": [
    { species: "seel", minLevel: 30, maxLevel: 32, weight: 40 },
    { species: "psyduck", minLevel: 30, maxLevel: 32, weight: 20 },
    { species: "golduck", minLevel: 32, maxLevel: 34, weight: 15 },
    { species: "zubat", minLevel: 24, maxLevel: 24, weight: 10 },
    { species: "golbat", minLevel: 26, maxLevel: 30, weight: 10 },
    { species: "dewgong", minLevel: 32, maxLevel: 34, weight: 5 },
  ],
  "seafoam-islands-west": [
    { species: "seel", minLevel: 30, maxLevel: 34, weight: 50 },
    { species: "psyduck", minLevel: 32, maxLevel: 32, weight: 10 },
    { species: "golduck", minLevel: 32, maxLevel: 34, weight: 15 },
    { species: "golbat", minLevel: 26, maxLevel: 30, weight: 15 },
    { species: "dewgong", minLevel: 34, maxLevel: 36, weight: 10 },
  ],
  "digletts-cave-route-2": DIGLETTS_CAVE_ROUTE_2,
  "digletts-cave-2": DIGLETTS_CAVE_ROUTE_2,
  "digletts-cave-3": DIGLETTS_CAVE_ROUTE_2,
  "digletts-cave-route-11": DIGLETTS_CAVE_ROUTE_2,
  "cerulean-cave": [
    { species: "magneton", minLevel: 49, maxLevel: 49, weight: 20 },
    { species: "parasect", minLevel: 49, maxLevel: 58, weight: 25 },
    { species: "golbat", minLevel: 46, maxLevel: 55, weight: 14 },
    { species: "machoke", minLevel: 46, maxLevel: 46, weight: 10 },
    { species: "primeape", minLevel: 52, maxLevel: 61, weight: 11 },
    { species: "ditto", minLevel: 52, maxLevel: 61, weight: 11 },
    { species: "electrode", minLevel: 58, maxLevel: 58, weight: 5 },
    { species: "wobbuffet", minLevel: 55, maxLevel: 55, weight: 4 },
  ],
  "power-plant": [
    { species: "voltorb", minLevel: 22, maxLevel: 25, weight: 30 },
    { species: "magnemite", minLevel: 22, maxLevel: 25, weight: 30 },
    { species: "pikachu", minLevel: 22, maxLevel: 26, weight: 25 },
    { species: "magneton", minLevel: 31, maxLevel: 34, weight: 10 },
    { species: "electabuzz", minLevel: 32, maxLevel: 35, weight: 5 },
  ],
  "pokemon-tower": [
    { species: "gastly", minLevel: 13, maxLevel: 19, weight: 86 },
    { species: "haunter", minLevel: 20, maxLevel: 20, weight: 5 },
    { species: "cubone", minLevel: 15, maxLevel: 17, weight: 9 },
  ],
  "safari-zone": [
    { species: "rhyhorn", minLevel: 25, maxLevel: 25, weight: 20 },
    { species: "nidoran-m", minLevel: 22, maxLevel: 22, weight: 20 },
    { species: "exeggcute", minLevel: 24, maxLevel: 25, weight: 20 },
    { species: "venonat", minLevel: 22, maxLevel: 22, weight: 15 },
    { species: "nidorino", minLevel: 31, maxLevel: 31, weight: 10 },
    { species: "nidorina", minLevel: 31, maxLevel: 31, weight: 5 },
    { species: "parasect", minLevel: 30, maxLevel: 30, weight: 5 },
    { species: "scyther", minLevel: 23, maxLevel: 23, weight: 4 },
    { species: "chansey", minLevel: 23, maxLevel: 23, weight: 1 },
  ],
  "pokemon-mansion": [
    { species: "koffing", minLevel: 28, maxLevel: 30, weight: 30 },
    { species: "raticate", minLevel: 32, maxLevel: 36, weight: 30 },
    { species: "growlithe", minLevel: 30, maxLevel: 32, weight: 15 },
    { species: "rattata", minLevel: 26, maxLevel: 28, weight: 15 },
    { species: "grimer", minLevel: 28, maxLevel: 28, weight: 5 },
    { species: "weezing", minLevel: 32, maxLevel: 32, weight: 5 },
  ],
};
