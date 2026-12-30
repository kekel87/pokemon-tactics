// Généré par scripts/build-unova-data.ts, ne pas éditer.
// Rencontres sauvages d'Unys (herbe, grottes et eau), version Noir. Source : PokeAPI (CSV), relevé du 2026-12-25.
// Le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

const MOOR_OF_ICIRRUS: readonly WildEncounterSlot[] = [
  { species: "palpitoad", minLevel: 30, maxLevel: 33, weight: 40 },
  { species: "accelgor", minLevel: 30, maxLevel: 33, weight: 40 },
  { species: "stunfisk", minLevel: 31, maxLevel: 32, weight: 20 },
];

const UNOVA_ROUTE_1_1: readonly WildEncounterSlot[] = [
  { species: "patrat", minLevel: 2, maxLevel: 4, weight: 50 },
  { species: "lillipup", minLevel: 2, maxLevel: 4, weight: 50 },
];

const UNOVA_ROUTE_2_1: readonly WildEncounterSlot[] = [
  { species: "patrat", minLevel: 4, maxLevel: 7, weight: 40 },
  { species: "lillipup", minLevel: 4, maxLevel: 7, weight: 40 },
  { species: "purrloin", minLevel: 4, maxLevel: 5, weight: 20 },
];

const UNOVA_ROUTE_3_1: readonly WildEncounterSlot[] = [
  { species: "pidove", minLevel: 8, maxLevel: 11, weight: 50 },
  { species: "patrat", minLevel: 8, maxLevel: 8, weight: 25 },
  { species: "lillipup", minLevel: 9, maxLevel: 9, weight: 13 },
  { species: "purrloin", minLevel: 9, maxLevel: 9, weight: 13 },
];

const UNOVA_ROUTE_4_1: readonly WildEncounterSlot[] = [
  { species: "sandile", minLevel: 15, maxLevel: 18, weight: 40 },
  { species: "darumaka", minLevel: 15, maxLevel: 18, weight: 40 },
  { species: "scraggy", minLevel: 16, maxLevel: 17, weight: 20 },
];

const UNOVA_ROUTE_5_1: readonly WildEncounterSlot[] = [
  { species: "gothita", minLevel: 19, maxLevel: 22, weight: 30 },
  { species: "minccino", minLevel: 19, maxLevel: 22, weight: 30 },
  { species: "trubbish", minLevel: 19, maxLevel: 21, weight: 20 },
  { species: "liepard", minLevel: 20, maxLevel: 22, weight: 20 },
];

const UNOVA_ROUTE_6_1: readonly WildEncounterSlot[] = [
  { species: "pidove", minLevel: 23, maxLevel: 25, weight: 31 },
  { species: "deerling", minLevel: 22, maxLevel: 24, weight: 24 },
  { species: "karrablast", minLevel: 22, maxLevel: 24, weight: 17 },
  { species: "vanillite", minLevel: 23, maxLevel: 25, weight: 10 },
  { species: "foongus", minLevel: 23, maxLevel: 25, weight: 10 },
  { species: "swadloon", minLevel: 23, maxLevel: 23, weight: 7 },
];

const UNOVA_ROUTE_7_1: readonly WildEncounterSlot[] = [
  { species: "pidove", minLevel: 26, maxLevel: 28, weight: 53 },
  { species: "cubchoo", minLevel: 26, maxLevel: 28, weight: 18 },
  { species: "deerling", minLevel: 26, maxLevel: 26, weight: 12 },
  { species: "watchog", minLevel: 27, maxLevel: 29, weight: 12 },
  { species: "foongus", minLevel: 27, maxLevel: 29, weight: 6 },
];

const UNOVA_ROUTE_9_1: readonly WildEncounterSlot[] = [
  { species: "gothorita", minLevel: 31, maxLevel: 34, weight: 30 },
  { species: "minccino", minLevel: 32, maxLevel: 32, weight: 20 },
  { species: "garbodor", minLevel: 31, maxLevel: 33, weight: 20 },
  { species: "pawniard", minLevel: 31, maxLevel: 34, weight: 20 },
  { species: "liepard", minLevel: 33, maxLevel: 33, weight: 10 },
];

const UNOVA_ROUTE_10_1: readonly WildEncounterSlot[] = [
  { species: "herdier", minLevel: 33, maxLevel: 34, weight: 38 },
  { species: "vullaby", minLevel: 34, maxLevel: 36, weight: 38 },
  { species: "foongus", minLevel: 33, maxLevel: 35, weight: 13 },
  { species: "sawk", minLevel: 33, maxLevel: 36, weight: 13 },
];

const UNOVA_ROUTE_11_1: readonly WildEncounterSlot[] = [
  { species: "vullaby", minLevel: 48, maxLevel: 50, weight: 25 },
  { species: "golduck", minLevel: 47, maxLevel: 47, weight: 20 },
  { species: "gligar", minLevel: 47, maxLevel: 50, weight: 15 },
  { species: "foongus", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "zangoose", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "seviper", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "karrablast", minLevel: 49, maxLevel: 49, weight: 5 },
  { species: "pawniard", minLevel: 50, maxLevel: 50, weight: 5 },
];

const UNOVA_ROUTE_12_1: readonly WildEncounterSlot[] = [
  { species: "combee", minLevel: 47, maxLevel: 47, weight: 20 },
  { species: "sunkern", minLevel: 47, maxLevel: 47, weight: 20 },
  { species: "unfezant", minLevel: 48, maxLevel: 50, weight: 15 },
  { species: "rapidash", minLevel: 49, maxLevel: 49, weight: 10 },
  { species: "cherrim", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "kakuna", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "heracross", minLevel: 50, maxLevel: 50, weight: 5 },
  { species: "pinsir", minLevel: 50, maxLevel: 50, weight: 5 },
  { species: "dunsparce", minLevel: 48, maxLevel: 48, weight: 5 },
];

const UNOVA_ROUTE_13_1: readonly WildEncounterSlot[] = [
  { species: "tangela", minLevel: 47, maxLevel: 49, weight: 25 },
  { species: "swellow", minLevel: 47, maxLevel: 47, weight: 20 },
  { species: "golbat", minLevel: 48, maxLevel: 50, weight: 15 },
  { species: "lunatone", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "solrock", minLevel: 48, maxLevel: 48, weight: 10 },
  { species: "drifblim", minLevel: 49, maxLevel: 49, weight: 10 },
  { species: "absol", minLevel: 48, maxLevel: 50, weight: 10 },
];

const UNOVA_ROUTE_14_1: readonly WildEncounterSlot[] = [
  { species: "golduck", minLevel: 47, maxLevel: 47, weight: 20 },
  { species: "jigglypuff", minLevel: 48, maxLevel: 48, weight: 20 },
  { species: "tropius", minLevel: 48, maxLevel: 50, weight: 15 },
  { species: "mienfoo", minLevel: 49, maxLevel: 49, weight: 10 },
  { species: "altaria", minLevel: 49, maxLevel: 49, weight: 10 },
  { species: "drifblim", minLevel: 49, maxLevel: 49, weight: 10 },
  { species: "beheeyem", minLevel: 48, maxLevel: 50, weight: 10 },
  { species: "shuckle", minLevel: 49, maxLevel: 49, weight: 5 },
];

const UNOVA_ROUTE_15_1: readonly WildEncounterSlot[] = [
  { species: "fearow", minLevel: 48, maxLevel: 50, weight: 30 },
  { species: "marowak", minLevel: 47, maxLevel: 47, weight: 20 },
  { species: "gligar", minLevel: 47, maxLevel: 49, weight: 15 },
  { species: "sawk", minLevel: 48, maxLevel: 49, weight: 15 },
  { species: "kangaskhan", minLevel: 49, maxLevel: 49, weight: 10 },
  { species: "pupitar", minLevel: 48, maxLevel: 50, weight: 10 },
];

const UNOVA_ROUTE_17_1: readonly WildEncounterSlot[] = [
  { species: "jellicent", minLevel: 5, maxLevel: 15, weight: 100 },
];

const UNOVA_ROUTE_18_1: readonly WildEncounterSlot[] = [
  { species: "scraggy", minLevel: 28, maxLevel: 31, weight: 40 },
  { species: "dwebble", minLevel: 30, maxLevel: 31, weight: 30 },
  { species: "watchog", minLevel: 28, maxLevel: 30, weight: 20 },
  { species: "sawk", minLevel: 29, maxLevel: 31, weight: 10 },
];

const PINWHEEL_FOREST_2: readonly WildEncounterSlot[] = [
  { species: "cottonee", minLevel: 14, maxLevel: 17, weight: 35 },
  { species: "sewaddle", minLevel: 14, maxLevel: 17, weight: 35 },
  { species: "pidove", minLevel: 15, maxLevel: 16, weight: 15 },
  { species: "venipede", minLevel: 15, maxLevel: 16, weight: 15 },
];

const CHARGESTONE_CAVE_SOUTH: readonly WildEncounterSlot[] = [
  { species: "joltik", minLevel: 24, maxLevel: 27, weight: 38 },
  { species: "klink", minLevel: 25, maxLevel: 27, weight: 28 },
  { species: "ferroseed", minLevel: 24, maxLevel: 27, weight: 20 },
  { species: "boldore", minLevel: 24, maxLevel: 24, weight: 10 },
  { species: "tynamo", minLevel: 27, maxLevel: 27, weight: 4 },
];

const TWIST_MOUNTAIN_WEST: readonly WildEncounterSlot[] = [
  { species: "boldore", minLevel: 28, maxLevel: 31, weight: 39 },
  { species: "gurdurr", minLevel: 28, maxLevel: 30, weight: 27 },
  { species: "cubchoo", minLevel: 28, maxLevel: 31, weight: 19 },
  { species: "woobat", minLevel: 28, maxLevel: 31, weight: 14 },
  { species: "cryogonal", minLevel: 28, maxLevel: 31, weight: 2 },
];

const VICTORY_ROAD_SOUTH: readonly WildEncounterSlot[] = [
  { species: "durant", minLevel: 37, maxLevel: 42, weight: 37 },
  { species: "boldore", minLevel: 37, maxLevel: 41, weight: 27 },
  { species: "woobat", minLevel: 37, maxLevel: 42, weight: 17 },
  { species: "mienfoo", minLevel: 38, maxLevel: 41, weight: 10 },
  { species: "heatmor", minLevel: 37, maxLevel: 40, weight: 3 },
  { species: "deino", minLevel: 38, maxLevel: 40, weight: 3 },
  { species: "vullaby", minLevel: 37, maxLevel: 40, weight: 2 },
];

export const UNOVA_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
  dreamyard: [
    { species: "patrat", minLevel: 8, maxLevel: 11, weight: 40 },
    { species: "purrloin", minLevel: 8, maxLevel: 11, weight: 40 },
    { species: "munna", minLevel: 8, maxLevel: 10, weight: 20 },
  ],
  "wellspring-cave": [
    { species: "roggenrola", minLevel: 10, maxLevel: 13, weight: 50 },
    { species: "woobat", minLevel: 10, maxLevel: 13, weight: 50 },
  ],
  "desert-resort": [
    { species: "sandile", minLevel: 19, maxLevel: 22, weight: 40 },
    { species: "darumaka", minLevel: 19, maxLevel: 20, weight: 30 },
    { species: "maractus", minLevel: 20, maxLevel: 20, weight: 10 },
    { species: "dwebble", minLevel: 20, maxLevel: 22, weight: 10 },
    { species: "scraggy", minLevel: 20, maxLevel: 20, weight: 5 },
    { species: "sigilyph", minLevel: 20, maxLevel: 20, weight: 5 },
  ],
  "relic-castle": [
    { species: "claydol", minLevel: 47, maxLevel: 50, weight: 25 },
    { species: "krokorok", minLevel: 34, maxLevel: 50, weight: 21 },
    { species: "cofagrigus", minLevel: 34, maxLevel: 50, weight: 18 },
    { species: "sandile", minLevel: 19, maxLevel: 22, weight: 13 },
    { species: "yamask", minLevel: 19, maxLevel: 22, weight: 13 },
    { species: "sandslash", minLevel: 47, maxLevel: 49, weight: 8 },
    { species: "onix", minLevel: 48, maxLevel: 49, weight: 4 },
  ],
  "lostlorn-forest": [
    { species: "cottonee", minLevel: 19, maxLevel: 22, weight: 35 },
    { species: "swadloon", minLevel: 20, maxLevel: 22, weight: 35 },
    { species: "pidove", minLevel: 21, maxLevel: 22, weight: 15 },
    { species: "venipede", minLevel: 20, maxLevel: 21, weight: 15 },
  ],
  "cold-storage": [
    { species: "herdier", minLevel: 21, maxLevel: 23, weight: 35 },
    { species: "vanillite", minLevel: 20, maxLevel: 23, weight: 30 },
    { species: "minccino", minLevel: 20, maxLevel: 20, weight: 20 },
    { species: "timburr", minLevel: 21, maxLevel: 22, weight: 15 },
  ],
  "mistralton-cave": [
    { species: "boldore", minLevel: 28, maxLevel: 31, weight: 50 },
    { species: "woobat", minLevel: 28, maxLevel: 30, weight: 30 },
    { species: "axew", minLevel: 30, maxLevel: 31, weight: 20 },
  ],
  "celestial-tower": [
    { species: "litwick", minLevel: 26, maxLevel: 29, weight: 76 },
    { species: "elgyem", minLevel: 26, maxLevel: 29, weight: 24 },
  ],
  "dragonspiral-tower": [
    { species: "golett", minLevel: 30, maxLevel: 33, weight: 21 },
    { species: "pidove", minLevel: 30, maxLevel: 31, weight: 17 },
    { species: "deerling", minLevel: 30, maxLevel: 32, weight: 17 },
    { species: "druddigon", minLevel: 30, maxLevel: 33, weight: 13 },
    { species: "mienfoo", minLevel: 30, maxLevel: 33, weight: 11 },
    { species: "vanillite", minLevel: 31, maxLevel: 33, weight: 9 },
    { species: "unfezant", minLevel: 32, maxLevel: 32, weight: 9 },
    { species: "cubchoo", minLevel: 33, maxLevel: 33, weight: 3 },
  ],
  "moor-of-icirrus": MOOR_OF_ICIRRUS,
  "challengers-cave": [
    { species: "boldore", minLevel: 48, maxLevel: 48, weight: 20 },
    { species: "woobat", minLevel: 47, maxLevel: 47, weight: 20 },
    { species: "graveler", minLevel: 47, maxLevel: 49, weight: 20 },
    { species: "lickitung", minLevel: 49, maxLevel: 50, weight: 15 },
    { species: "sableye", minLevel: 49, maxLevel: 49, weight: 10 },
    { species: "mawile", minLevel: 49, maxLevel: 49, weight: 10 },
    { species: "riolu", minLevel: 49, maxLevel: 50, weight: 5 },
  ],
  "giant-chasm": [
    { species: "piloswine", minLevel: 47, maxLevel: 59, weight: 19 },
    { species: "golbat", minLevel: 47, maxLevel: 57, weight: 14 },
    { species: "lunatone", minLevel: 48, maxLevel: 60, weight: 10 },
    { species: "solrock", minLevel: 48, maxLevel: 60, weight: 10 },
    { species: "clefairy", minLevel: 52, maxLevel: 54, weight: 8 },
    { species: "tangela", minLevel: 47, maxLevel: 49, weight: 6 },
    { species: "swellow", minLevel: 47, maxLevel: 47, weight: 5 },
    { species: "sneasel", minLevel: 48, maxLevel: 58, weight: 5 },
    { species: "delibird", minLevel: 48, maxLevel: 58, weight: 5 },
    { species: "jynx", minLevel: 48, maxLevel: 60, weight: 5 },
    { species: "ditto", minLevel: 53, maxLevel: 55, weight: 4 },
    { species: "drifblim", minLevel: 49, maxLevel: 49, weight: 3 },
    { species: "absol", minLevel: 48, maxLevel: 50, weight: 3 },
    { species: "boldore", minLevel: 49, maxLevel: 59, weight: 3 },
    { species: "metang", minLevel: 53, maxLevel: 55, weight: 3 },
  ],
  "undella-bay": [
    { species: "mantyke", minLevel: 25, maxLevel: 55, weight: 47 },
    { species: "wingull", minLevel: 25, maxLevel: 55, weight: 32 },
    { species: "spheal", minLevel: 25, maxLevel: 55, weight: 16 },
    { species: "pelipper", minLevel: 25, maxLevel: 55, weight: 5 },
  ],
  "abundant-shrine": [
    { species: "chimecho", minLevel: 47, maxLevel: 49, weight: 30 },
    { species: "vulpix", minLevel: 47, maxLevel: 47, weight: 20 },
    { species: "noctowl", minLevel: 48, maxLevel: 50, weight: 15 },
    { species: "cottonee", minLevel: 48, maxLevel: 48, weight: 10 },
    { species: "stantler", minLevel: 48, maxLevel: 48, weight: 10 },
    { species: "bronzong", minLevel: 48, maxLevel: 50, weight: 10 },
    { species: "murkrow", minLevel: 48, maxLevel: 48, weight: 5 },
  ],
  "unova-route-1-1": UNOVA_ROUTE_1_1,
  "unova-route-1-2": UNOVA_ROUTE_1_1,
  "unova-route-1-3": UNOVA_ROUTE_1_1,
  "unova-route-2-1": UNOVA_ROUTE_2_1,
  "unova-route-2-2": UNOVA_ROUTE_2_1,
  "unova-route-2-3": UNOVA_ROUTE_2_1,
  "unova-route-3-1": UNOVA_ROUTE_3_1,
  "unova-route-3-2": UNOVA_ROUTE_3_1,
  "unova-route-3-3": UNOVA_ROUTE_3_1,
  "unova-route-3-4": UNOVA_ROUTE_3_1,
  "unova-route-3-5": UNOVA_ROUTE_3_1,
  "unova-route-4-1": UNOVA_ROUTE_4_1,
  "unova-route-4-2": UNOVA_ROUTE_4_1,
  "unova-route-4-3": UNOVA_ROUTE_4_1,
  "unova-route-4-4": UNOVA_ROUTE_4_1,
  "unova-route-4-5": UNOVA_ROUTE_4_1,
  "unova-route-5-1": UNOVA_ROUTE_5_1,
  "unova-route-5-2": UNOVA_ROUTE_5_1,
  "unova-route-5-3": UNOVA_ROUTE_5_1,
  "unova-route-6-1": UNOVA_ROUTE_6_1,
  "unova-route-6-2": UNOVA_ROUTE_6_1,
  "unova-route-6-3": UNOVA_ROUTE_6_1,
  "unova-route-7-1": UNOVA_ROUTE_7_1,
  "unova-route-7-2": UNOVA_ROUTE_7_1,
  "unova-route-7-3": UNOVA_ROUTE_7_1,
  "unova-route-8-1": MOOR_OF_ICIRRUS,
  "unova-route-8-2": MOOR_OF_ICIRRUS,
  "unova-route-8-3": MOOR_OF_ICIRRUS,
  "unova-route-9-1": UNOVA_ROUTE_9_1,
  "unova-route-9-2": UNOVA_ROUTE_9_1,
  "unova-route-9-3": UNOVA_ROUTE_9_1,
  "unova-route-10-1": UNOVA_ROUTE_10_1,
  "unova-route-10-2": UNOVA_ROUTE_10_1,
  "unova-route-10-3": UNOVA_ROUTE_10_1,
  "unova-route-10-4": UNOVA_ROUTE_10_1,
  "unova-route-11-1": UNOVA_ROUTE_11_1,
  "unova-route-11-2": UNOVA_ROUTE_11_1,
  "unova-route-11-3": UNOVA_ROUTE_11_1,
  "unova-route-12-1": UNOVA_ROUTE_12_1,
  "unova-route-12-2": UNOVA_ROUTE_12_1,
  "unova-route-12-3": UNOVA_ROUTE_12_1,
  "unova-route-13-1": UNOVA_ROUTE_13_1,
  "unova-route-13-2": UNOVA_ROUTE_13_1,
  "unova-route-13-3": UNOVA_ROUTE_13_1,
  "unova-route-13-4": UNOVA_ROUTE_13_1,
  "unova-route-14-1": UNOVA_ROUTE_14_1,
  "unova-route-14-2": UNOVA_ROUTE_14_1,
  "unova-route-14-3": UNOVA_ROUTE_14_1,
  "unova-route-14-4": UNOVA_ROUTE_14_1,
  "unova-route-14-5": UNOVA_ROUTE_14_1,
  "unova-route-15-1": UNOVA_ROUTE_15_1,
  "unova-route-15-2": UNOVA_ROUTE_15_1,
  "unova-route-16-1": UNOVA_ROUTE_5_1,
  "unova-route-16-2": UNOVA_ROUTE_5_1,
  "unova-route-16-3": UNOVA_ROUTE_5_1,
  "unova-route-16-4": UNOVA_ROUTE_5_1,
  "unova-route-16-5": UNOVA_ROUTE_5_1,
  "unova-route-17-1": UNOVA_ROUTE_17_1,
  "unova-route-17-2": UNOVA_ROUTE_17_1,
  "unova-route-17-3": UNOVA_ROUTE_17_1,
  "unova-route-18-1": UNOVA_ROUTE_18_1,
  "unova-route-18-2": UNOVA_ROUTE_18_1,
  "pinwheel-forest-east": [
    { species: "tympole", minLevel: 12, maxLevel: 15, weight: 40 },
    { species: "pidove", minLevel: 12, maxLevel: 13, weight: 30 },
    { species: "timburr", minLevel: 13, maxLevel: 14, weight: 20 },
    { species: "sawk", minLevel: 12, maxLevel: 15, weight: 10 },
  ],
  "pinwheel-forest-2": PINWHEEL_FOREST_2,
  "pinwheel-forest-west": PINWHEEL_FOREST_2,
  "chargestone-cave-south": CHARGESTONE_CAVE_SOUTH,
  "chargestone-cave-2": CHARGESTONE_CAVE_SOUTH,
  "chargestone-cave-3": CHARGESTONE_CAVE_SOUTH,
  "chargestone-cave-north": CHARGESTONE_CAVE_SOUTH,
  "twist-mountain-west": TWIST_MOUNTAIN_WEST,
  "twist-mountain-2": TWIST_MOUNTAIN_WEST,
  "twist-mountain-3": TWIST_MOUNTAIN_WEST,
  "twist-mountain-east": TWIST_MOUNTAIN_WEST,
  "victory-road-south": VICTORY_ROAD_SOUTH,
  "victory-road-2": VICTORY_ROAD_SOUTH,
  "victory-road-north": VICTORY_ROAD_SOUTH,
};
