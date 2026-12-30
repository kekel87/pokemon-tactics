// Généré par scripts/build-johto-data.ts, ne pas éditer.
// Rencontres sauvages de Johto (herbe, grottes et eau). Source : pret/pokeheartgold, commit da82c9d3, gs_enc_data.json.
// Les deux versions et les trois moments de la journée comptent à parts égales ; le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

const ROUTE_34_3: readonly WildEncounterSlot[] = [
  { species: "drowzee", minLevel: 10, maxLevel: 12, weight: 50 },
  { species: "rattata", minLevel: 11, maxLevel: 13, weight: 35 },
  { species: "abra", minLevel: 10, maxLevel: 10, weight: 10 },
  { species: "ditto", minLevel: 10, maxLevel: 10, weight: 5 },
];

const ROUTE_31_2: readonly WildEncounterSlot[] = [
  { species: "bellsprout", minLevel: 3, maxLevel: 3, weight: 20 },
  { species: "pidgey", minLevel: 3, maxLevel: 5, weight: 17 },
  { species: "rattata", minLevel: 4, maxLevel: 5, weight: 13 },
  { species: "caterpie", minLevel: 4, maxLevel: 5, weight: 12 },
  { species: "weedle", minLevel: 4, maxLevel: 5, weight: 11 },
  { species: "hoothoot", minLevel: 4, maxLevel: 5, weight: 8 },
  { species: "spinarak", minLevel: 3, maxLevel: 3, weight: 5 },
  { species: "metapod", minLevel: 5, maxLevel: 5, weight: 5 },
  { species: "ledyba", minLevel: 4, maxLevel: 4, weight: 5 },
  { species: "kakuna", minLevel: 5, maxLevel: 5, weight: 4 },
];

const ROUTE_30_2: readonly WildEncounterSlot[] = [
  { species: "pidgey", minLevel: 2, maxLevel: 4, weight: 25 },
  { species: "hoothoot", minLevel: 3, maxLevel: 4, weight: 15 },
  { species: "caterpie", minLevel: 3, maxLevel: 4, weight: 14 },
  { species: "weedle", minLevel: 3, maxLevel: 4, weight: 14 },
  { species: "rattata", minLevel: 3, maxLevel: 4, weight: 13 },
  { species: "spinarak", minLevel: 2, maxLevel: 2, weight: 5 },
  { species: "ledyba", minLevel: 3, maxLevel: 3, weight: 5 },
  { species: "metapod", minLevel: 4, maxLevel: 4, weight: 4 },
  { species: "kakuna", minLevel: 4, maxLevel: 4, weight: 4 },
];

const ROUTE_39_2: readonly WildEncounterSlot[] = [
  { species: "raticate", minLevel: 17, maxLevel: 17, weight: 30 },
  { species: "magnemite", minLevel: 16, maxLevel: 16, weight: 20 },
  { species: "rattata", minLevel: 16, maxLevel: 16, weight: 17 },
  { species: "meowth", minLevel: 16, maxLevel: 16, weight: 17 },
  { species: "farfetch-d", minLevel: 16, maxLevel: 16, weight: 7 },
  { species: "miltank", minLevel: 15, maxLevel: 15, weight: 5 },
  { species: "tauros", minLevel: 15, maxLevel: 15, weight: 5 },
];

const ROUTE_42_1: readonly WildEncounterSlot[] = [
  { species: "mareep", minLevel: 13, maxLevel: 15, weight: 40 },
  { species: "spearow", minLevel: 14, maxLevel: 16, weight: 23 },
  { species: "mankey", minLevel: 15, maxLevel: 15, weight: 15 },
  { species: "zubat", minLevel: 14, maxLevel: 16, weight: 12 },
  { species: "flaaffy", minLevel: 15, maxLevel: 17, weight: 10 },
];

const ROUTE_32_2: readonly WildEncounterSlot[] = [
  { species: "bellsprout", minLevel: 6, maxLevel: 6, weight: 27 },
  { species: "rattata", minLevel: 4, maxLevel: 6, weight: 20 },
  { species: "mareep", minLevel: 6, maxLevel: 6, weight: 17 },
  { species: "ekans", minLevel: 4, maxLevel: 4, weight: 15 },
  { species: "wooper", minLevel: 6, maxLevel: 6, weight: 12 },
  { species: "hoppip", minLevel: 6, maxLevel: 6, weight: 7 },
  { species: "zubat", minLevel: 4, maxLevel: 4, weight: 3 },
];

const ROUTE_45_2: readonly WildEncounterSlot[] = [
  { species: "graveler", minLevel: 23, maxLevel: 27, weight: 47 },
  { species: "geodude", minLevel: 23, maxLevel: 23, weight: 30 },
  { species: "gligar", minLevel: 24, maxLevel: 24, weight: 10 },
  { species: "phanpy", minLevel: 20, maxLevel: 20, weight: 5 },
  { species: "teddiursa", minLevel: 20, maxLevel: 20, weight: 5 },
  { species: "skarmory", minLevel: 27, maxLevel: 27, weight: 2 },
];

const ROUTE_44_2: readonly WildEncounterSlot[] = [
  { species: "weepinbell", minLevel: 22, maxLevel: 24, weight: 35 },
  { species: "tangela", minLevel: 23, maxLevel: 23, weight: 30 },
  { species: "bellsprout", minLevel: 22, maxLevel: 22, weight: 20 },
  { species: "lickitung", minLevel: 24, maxLevel: 26, weight: 15 },
];

const ROUTE_46_1: readonly WildEncounterSlot[] = [
  { species: "geodude", minLevel: 2, maxLevel: 3, weight: 42 },
  { species: "rattata", minLevel: 2, maxLevel: 4, weight: 35 },
  { species: "spearow", minLevel: 2, maxLevel: 3, weight: 23 },
];

const ROUTE_33_1: readonly WildEncounterSlot[] = [
  { species: "rattata", minLevel: 4, maxLevel: 7, weight: 33 },
  { species: "hoppip", minLevel: 6, maxLevel: 8, weight: 23 },
  { species: "zubat", minLevel: 4, maxLevel: 8, weight: 15 },
  { species: "ekans", minLevel: 7, maxLevel: 7, weight: 15 },
  { species: "spearow", minLevel: 6, maxLevel: 6, weight: 13 },
];

const ROUTE_36_1: readonly WildEncounterSlot[] = [
  { species: "nidoran-m", minLevel: 12, maxLevel: 13, weight: 30 },
  { species: "nidoran-f", minLevel: 12, maxLevel: 13, weight: 30 },
  { species: "pidgey", minLevel: 12, maxLevel: 15, weight: 15 },
  { species: "hoothoot", minLevel: 13, maxLevel: 15, weight: 8 },
  { species: "growlithe", minLevel: 13, maxLevel: 15, weight: 6 },
  { species: "vulpix", minLevel: 13, maxLevel: 15, weight: 6 },
  { species: "stantler", minLevel: 13, maxLevel: 13, weight: 5 },
];

const ROUTE_38_2: readonly WildEncounterSlot[] = [
  { species: "raticate", minLevel: 16, maxLevel: 16, weight: 30 },
  { species: "magnemite", minLevel: 16, maxLevel: 16, weight: 20 },
  { species: "rattata", minLevel: 16, maxLevel: 16, weight: 17 },
  { species: "meowth", minLevel: 16, maxLevel: 16, weight: 17 },
  { species: "farfetch-d", minLevel: 16, maxLevel: 16, weight: 7 },
  { species: "miltank", minLevel: 13, maxLevel: 13, weight: 5 },
  { species: "tauros", minLevel: 13, maxLevel: 13, weight: 4 },
  { species: "snubbull", minLevel: 13, maxLevel: 13, weight: 1 },
];

const ROUTE_35_3: readonly WildEncounterSlot[] = [
  { species: "nidoran-m", minLevel: 12, maxLevel: 12, weight: 30 },
  { species: "nidoran-f", minLevel: 12, maxLevel: 12, weight: 30 },
  { species: "drowzee", minLevel: 14, maxLevel: 14, weight: 20 },
  { species: "abra", minLevel: 10, maxLevel: 10, weight: 10 },
  { species: "ditto", minLevel: 10, maxLevel: 10, weight: 4 },
  { species: "pidgey", minLevel: 14, maxLevel: 14, weight: 3 },
  { species: "hoothoot", minLevel: 14, maxLevel: 14, weight: 2 },
  { species: "yanma", minLevel: 12, maxLevel: 12, weight: 1 },
];

const ROUTE_29_3: readonly WildEncounterSlot[] = [
  { species: "pidgey", minLevel: 2, maxLevel: 4, weight: 37 },
  { species: "hoothoot", minLevel: 2, maxLevel: 4, weight: 28 },
  { species: "sentret", minLevel: 2, maxLevel: 4, weight: 27 },
  { species: "rattata", minLevel: 2, maxLevel: 4, weight: 8 },
];

const ROUTE_40_2: readonly WildEncounterSlot[] = [
  { species: "tentacool", minLevel: 10, maxLevel: 25, weight: 90 },
  { species: "tentacruel", minLevel: 15, maxLevel: 25, weight: 10 },
];

const ROUTE_41_1: readonly WildEncounterSlot[] = [
  { species: "tentacool", minLevel: 10, maxLevel: 25, weight: 75 },
  { species: "tentacruel", minLevel: 15, maxLevel: 25, weight: 20 },
  { species: "mantine", minLevel: 15, maxLevel: 25, weight: 5 },
];

const ROUTE_27_1: readonly WildEncounterSlot[] = [
  { species: "doduo", minLevel: 28, maxLevel: 30, weight: 30 },
  { species: "raticate", minLevel: 28, maxLevel: 30, weight: 28 },
  { species: "quagsire", minLevel: 28, maxLevel: 30, weight: 17 },
  { species: "arbok", minLevel: 28, maxLevel: 28, weight: 15 },
  { species: "ponyta", minLevel: 32, maxLevel: 32, weight: 5 },
  { species: "sandslash", minLevel: 30, maxLevel: 30, weight: 2 },
  { species: "dodrio", minLevel: 30, maxLevel: 30, weight: 2 },
];

const ROUTE_26_1: readonly WildEncounterSlot[] = [
  { species: "raticate", minLevel: 28, maxLevel: 30, weight: 30 },
  { species: "doduo", minLevel: 28, maxLevel: 30, weight: 28 },
  { species: "ponyta", minLevel: 32, maxLevel: 32, weight: 20 },
  { species: "sandslash", minLevel: 28, maxLevel: 28, weight: 15 },
  { species: "quagsire", minLevel: 30, maxLevel: 30, weight: 2 },
  { species: "dodrio", minLevel: 30, maxLevel: 30, weight: 2 },
  { species: "arbok", minLevel: 30, maxLevel: 30, weight: 2 },
];

const UNION_CAVE_NORTH: readonly WildEncounterSlot[] = [
  { species: "geodude", minLevel: 6, maxLevel: 6, weight: 30 },
  { species: "zubat", minLevel: 5, maxLevel: 7, weight: 25 },
  { species: "rattata", minLevel: 4, maxLevel: 6, weight: 25 },
  { species: "sandshrew", minLevel: 6, maxLevel: 6, weight: 15 },
  { species: "onix", minLevel: 6, maxLevel: 6, weight: 5 },
];

const ILEX_FOREST_EAST: readonly WildEncounterSlot[] = [
  { species: "oddish", minLevel: 5, maxLevel: 6, weight: 20 },
  { species: "caterpie", minLevel: 5, maxLevel: 6, weight: 18 },
  { species: "weedle", minLevel: 5, maxLevel: 6, weight: 18 },
  { species: "zubat", minLevel: 5, maxLevel: 6, weight: 12 },
  { species: "paras", minLevel: 5, maxLevel: 6, weight: 12 },
  { species: "metapod", minLevel: 5, maxLevel: 6, weight: 10 },
  { species: "kakuna", minLevel: 5, maxLevel: 6, weight: 10 },
];

const NATIONAL_PARK_SOUTH: readonly WildEncounterSlot[] = [
  { species: "hoothoot", minLevel: 10, maxLevel: 14, weight: 33 },
  { species: "caterpie", minLevel: 10, maxLevel: 12, weight: 13 },
  { species: "weedle", minLevel: 10, maxLevel: 12, weight: 13 },
  { species: "pidgey", minLevel: 10, maxLevel: 14, weight: 12 },
  { species: "metapod", minLevel: 10, maxLevel: 10, weight: 10 },
  { species: "kakuna", minLevel: 10, maxLevel: 10, weight: 10 },
  { species: "sunkern", minLevel: 10, maxLevel: 12, weight: 8 },
];

const ICE_PATH_WEST: readonly WildEncounterSlot[] = [
  { species: "swinub", minLevel: 21, maxLevel: 23, weight: 40 },
  { species: "golbat", minLevel: 22, maxLevel: 22, weight: 30 },
  { species: "zubat", minLevel: 22, maxLevel: 22, weight: 13 },
  { species: "delibird", minLevel: 22, maxLevel: 22, weight: 10 },
  { species: "jynx", minLevel: 22, maxLevel: 22, weight: 7 },
];

const DARK_CAVE_WEST: readonly WildEncounterSlot[] = [
  { species: "geodude", minLevel: 2, maxLevel: 4, weight: 60 },
  { species: "zubat", minLevel: 2, maxLevel: 4, weight: 39 },
  { species: "dunsparce", minLevel: 4, maxLevel: 4, weight: 1 },
];

const TOHJO_FALLS_WEST: readonly WildEncounterSlot[] = [
  { species: "zubat", minLevel: 22, maxLevel: 22, weight: 30 },
  { species: "raticate", minLevel: 22, maxLevel: 22, weight: 30 },
  { species: "golbat", minLevel: 22, maxLevel: 22, weight: 20 },
  { species: "slowpoke", minLevel: 21, maxLevel: 23, weight: 15 },
  { species: "rattata", minLevel: 20, maxLevel: 20, weight: 5 },
];

const VICTORY_ROAD_SOUTH: readonly WildEncounterSlot[] = [
  { species: "graveler", minLevel: 32, maxLevel: 32, weight: 30 },
  { species: "golbat", minLevel: 32, maxLevel: 32, weight: 30 },
  { species: "onix", minLevel: 34, maxLevel: 36, weight: 15 },
  { species: "donphan", minLevel: 33, maxLevel: 33, weight: 10 },
  { species: "ursaring", minLevel: 33, maxLevel: 33, weight: 10 },
  { species: "rhyhorn", minLevel: 35, maxLevel: 35, weight: 5 },
];

export const JOHTO_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
  "route-34-3": ROUTE_34_3,
  "route-31-2": ROUTE_31_2,
  "route-30-2": ROUTE_30_2,
  "route-39-2": ROUTE_39_2,
  "route-42-1": ROUTE_42_1,
  "route-42-3": ROUTE_42_1,
  "route-37-1": [
    { species: "pidgey", minLevel: 13, maxLevel: 15, weight: 30 },
    { species: "stantler", minLevel: 15, maxLevel: 15, weight: 30 },
    { species: "hoothoot", minLevel: 13, maxLevel: 15, weight: 13 },
    { species: "spinarak", minLevel: 13, maxLevel: 15, weight: 7 },
    { species: "ledyba", minLevel: 13, maxLevel: 15, weight: 7 },
    { species: "growlithe", minLevel: 14, maxLevel: 15, weight: 6 },
    { species: "vulpix", minLevel: 14, maxLevel: 15, weight: 6 },
    { species: "pidgeotto", minLevel: 15, maxLevel: 15, weight: 2 },
  ],
  "route-32-2": ROUTE_32_2,
  "route-32-5": ROUTE_32_2,
  "route-45-2": ROUTE_45_2,
  "route-44-2": ROUTE_44_2,
  "route-46-1": ROUTE_46_1,
  "route-33-1": ROUTE_33_1,
  "route-36-1": ROUTE_36_1,
  "route-38-2": ROUTE_38_2,
  "route-35-3": ROUTE_35_3,
  "route-34-1": ROUTE_34_3,
  "route-30-3": ROUTE_30_2,
  "route-39-1": ROUTE_39_2,
  "route-29-3": ROUTE_29_3,
  "route-36-3": ROUTE_36_1,
  "route-31-3": ROUTE_31_2,
  "route-42-2": ROUTE_42_1,
  "route-43-1": [
    { species: "flaaffy", minLevel: 15, maxLevel: 17, weight: 33 },
    { species: "girafarig", minLevel: 15, maxLevel: 15, weight: 30 },
    { species: "pidgeotto", minLevel: 17, maxLevel: 17, weight: 15 },
    { species: "mareep", minLevel: 15, maxLevel: 16, weight: 8 },
    { species: "noctowl", minLevel: 17, maxLevel: 17, weight: 7 },
    { species: "venonat", minLevel: 15, maxLevel: 17, weight: 7 },
  ],
  "route-32-4": ROUTE_32_2,
  "route-32-1": ROUTE_32_2,
  "route-45-4": ROUTE_45_2,
  "route-45-1": ROUTE_45_2,
  "route-29-1": ROUTE_29_3,
  "route-46-2": ROUTE_46_1,
  "route-34-2": ROUTE_34_3,
  "route-35-1": ROUTE_35_3,
  "route-42-4": ROUTE_42_1,
  "route-30-1": ROUTE_30_2,
  "route-31-1": ROUTE_31_2,
  "route-44-1": ROUTE_44_2,
  "route-38-3": ROUTE_38_2,
  "route-36-2": ROUTE_36_1,
  "route-32-6": ROUTE_32_2,
  "route-33-2": ROUTE_33_1,
  "route-32-3": ROUTE_32_2,
  "route-29-4": ROUTE_29_3,
  "route-46-3": ROUTE_46_1,
  "route-45-3": ROUTE_45_2,
  "route-38-1": ROUTE_38_2,
  "route-29-2": ROUTE_29_3,
  "route-35-2": ROUTE_35_3,
  "route-40-2": ROUTE_40_2,
  "route-40-3": ROUTE_40_2,
  "route-41-1": ROUTE_41_1,
  "route-41-2": ROUTE_41_1,
  "route-41-3": ROUTE_41_1,
  "sprout-tower": [
    { species: "rattata", minLevel: 3, maxLevel: 6, weight: 72 },
    { species: "gastly", minLevel: 3, maxLevel: 6, weight: 28 },
  ],
  "ruins-of-alph": [{ species: "natu", minLevel: 18, maxLevel: 24, weight: 100 }],
  "slowpoke-well": [
    { species: "zubat", minLevel: 5, maxLevel: 8, weight: 85 },
    { species: "slowpoke", minLevel: 6, maxLevel: 8, weight: 15 },
  ],
  "bell-tower": [
    { species: "rattata", minLevel: 20, maxLevel: 24, weight: 73 },
    { species: "gastly", minLevel: 20, maxLevel: 22, weight: 27 },
  ],
  "burned-tower": [
    { species: "rattata", minLevel: 13, maxLevel: 16, weight: 44 },
    { species: "koffing", minLevel: 14, maxLevel: 16, weight: 43 },
    { species: "zubat", minLevel: 14, maxLevel: 15, weight: 8 },
    { species: "raticate", minLevel: 15, maxLevel: 15, weight: 3 },
    { species: "magmar", minLevel: 14, maxLevel: 16, weight: 3 },
  ],
  "whirl-islands": [
    { species: "krabby", minLevel: 22, maxLevel: 25, weight: 50 },
    { species: "zubat", minLevel: 23, maxLevel: 24, weight: 30 },
    { species: "seel", minLevel: 22, maxLevel: 25, weight: 15 },
    { species: "golbat", minLevel: 23, maxLevel: 24, weight: 5 },
  ],
  "mt-mortar": [
    { species: "zubat", minLevel: 13, maxLevel: 15, weight: 33 },
    { species: "machop", minLevel: 13, maxLevel: 15, weight: 28 },
    { species: "geodude", minLevel: 13, maxLevel: 15, weight: 28 },
    { species: "rattata", minLevel: 14, maxLevel: 16, weight: 12 },
    { species: "marill", minLevel: 15, maxLevel: 15, weight: 1 },
  ],
  "lake-of-rage": [
    { species: "magikarp", minLevel: 5, maxLevel: 20, weight: 90 },
    { species: "gyarados", minLevel: 10, maxLevel: 20, weight: 10 },
  ],
  "dragons-den": [
    { species: "magikarp", minLevel: 5, maxLevel: 20, weight: 90 },
    { species: "dratini", minLevel: 5, maxLevel: 15, weight: 10 },
  ],
  "route-27-1": ROUTE_27_1,
  "route-27-2": ROUTE_27_1,
  "route-27-3": ROUTE_27_1,
  "route-26-1": ROUTE_26_1,
  "route-26-2": ROUTE_26_1,
  "route-26-3": ROUTE_26_1,
  "route-26-4": ROUTE_26_1,
  "route-26-5": ROUTE_26_1,
  "route-26-6": ROUTE_26_1,
  "route-26-7": ROUTE_26_1,
  "union-cave-north": UNION_CAVE_NORTH,
  "union-cave-2": [
    { species: "geodude", minLevel: 6, maxLevel: 8, weight: 30 },
    { species: "zubat", minLevel: 5, maxLevel: 9, weight: 25 },
    { species: "rattata", minLevel: 4, maxLevel: 8, weight: 23 },
    { species: "sandshrew", minLevel: 6, maxLevel: 8, weight: 15 },
    { species: "onix", minLevel: 6, maxLevel: 8, weight: 8 },
  ],
  "union-cave-south": UNION_CAVE_NORTH,
  "ilex-forest-east": ILEX_FOREST_EAST,
  "ilex-forest-2": ILEX_FOREST_EAST,
  "ilex-forest-north": ILEX_FOREST_EAST,
  "national-park-south": NATIONAL_PARK_SOUTH,
  "national-park-2": NATIONAL_PARK_SOUTH,
  "national-park-east": NATIONAL_PARK_SOUTH,
  "ice-path-west": ICE_PATH_WEST,
  "ice-path-2": ICE_PATH_WEST,
  "ice-path-3": [
    { species: "swinub", minLevel: 22, maxLevel: 24, weight: 40 },
    { species: "golbat", minLevel: 23, maxLevel: 23, weight: 30 },
    { species: "zubat", minLevel: 23, maxLevel: 23, weight: 13 },
    { species: "delibird", minLevel: 23, maxLevel: 23, weight: 10 },
    { species: "jynx", minLevel: 23, maxLevel: 23, weight: 7 },
  ],
  "ice-path-east": ICE_PATH_WEST,
  "dark-cave-west": DARK_CAVE_WEST,
  "dark-cave-2": DARK_CAVE_WEST,
  "dark-cave-east": [
    { species: "geodude", minLevel: 23, maxLevel: 23, weight: 30 },
    { species: "zubat", minLevel: 23, maxLevel: 23, weight: 30 },
    { species: "graveler", minLevel: 25, maxLevel: 25, weight: 20 },
    { species: "wobbuffet", minLevel: 20, maxLevel: 25, weight: 15 },
    { species: "golbat", minLevel: 23, maxLevel: 23, weight: 5 },
  ],
  "tohjo-falls-west": TOHJO_FALLS_WEST,
  "tohjo-falls-2": TOHJO_FALLS_WEST,
  "tohjo-falls-east": TOHJO_FALLS_WEST,
  "victory-road-south": VICTORY_ROAD_SOUTH,
  "victory-road-2": VICTORY_ROAD_SOUTH,
  "victory-road-north": VICTORY_ROAD_SOUTH,
};
