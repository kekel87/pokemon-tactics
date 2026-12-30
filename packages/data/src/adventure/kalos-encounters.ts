// Généré par scripts/build-kalos-data.ts, ne pas éditer.
// Rencontres sauvages de Kalos (herbe, fleurs, grottes et eau), version X. Source : PokeAPI (CSV), relevé du 2026-12-25.
// Le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

const KALOS_ROUTE_2_1: readonly WildEncounterSlot[] = [
  { species: "bunnelby", minLevel: 2, maxLevel: 3, weight: 20 },
  { species: "fletchling", minLevel: 2, maxLevel: 3, weight: 20 },
  { species: "scatterbug", minLevel: 2, maxLevel: 3, weight: 20 },
  { species: "zigzagoon", minLevel: 3, maxLevel: 4, weight: 15 },
  { species: "pidgey", minLevel: 3, maxLevel: 4, weight: 14 },
  { species: "weedle", minLevel: 3, maxLevel: 4, weight: 11 },
];

const KALOS_ROUTE_4_1: readonly WildEncounterSlot[] = [
  { species: "flabe-be", minLevel: 6, maxLevel: 8, weight: 35 },
  { species: "combee", minLevel: 6, maxLevel: 8, weight: 20 },
  { species: "ledyba", minLevel: 6, maxLevel: 8, weight: 20 },
  { species: "budew", minLevel: 8, maxLevel: 8, weight: 10 },
  { species: "skitty", minLevel: 8, maxLevel: 8, weight: 10 },
  { species: "ralts", minLevel: 8, maxLevel: 8, weight: 5 },
];

const KALOS_ROUTE_5_1: readonly WildEncounterSlot[] = [
  { species: "bunnelby", minLevel: 8, maxLevel: 10, weight: 20 },
  { species: "skiddo", minLevel: 8, maxLevel: 10, weight: 20 },
  { species: "furfrou", minLevel: 8, maxLevel: 10, weight: 15 },
  { species: "pancham", minLevel: 8, maxLevel: 10, weight: 15 },
  { species: "doduo", minLevel: 10, maxLevel: 10, weight: 10 },
  { species: "gulpin", minLevel: 10, maxLevel: 10, weight: 10 },
  { species: "abra", minLevel: 10, maxLevel: 10, weight: 5 },
  { species: "plusle", minLevel: 9, maxLevel: 10, weight: 5 },
];

const KALOS_ROUTE_6_1: readonly WildEncounterSlot[] = [
  { species: "oddish", minLevel: 10, maxLevel: 12, weight: 30 },
  { species: "sentret", minLevel: 10, maxLevel: 11, weight: 20 },
  { species: "espurr", minLevel: 11, maxLevel: 12, weight: 20 },
  { species: "honedge", minLevel: 11, maxLevel: 12, weight: 15 },
  { species: "nincada", minLevel: 12, maxLevel: 12, weight: 10 },
  { species: "kecleon", minLevel: 11, maxLevel: 12, weight: 5 },
];

const KALOS_ROUTE_7_1: readonly WildEncounterSlot[] = [
  { species: "flabe-be", minLevel: 12, maxLevel: 14, weight: 28 },
  { species: "croagunk", minLevel: 12, maxLevel: 14, weight: 17 },
  { species: "volbeat", minLevel: 13, maxLevel: 13, weight: 11 },
  { species: "illumise", minLevel: 13, maxLevel: 13, weight: 11 },
  { species: "swirlix", minLevel: 14, maxLevel: 14, weight: 11 },
  { species: "ducklett", minLevel: 14, maxLevel: 14, weight: 11 },
  { species: "roselia", minLevel: 14, maxLevel: 14, weight: 11 },
];

const KALOS_ROUTE_8_1: readonly WildEncounterSlot[] = [
  { species: "drifloon", minLevel: 13, maxLevel: 15, weight: 20 },
  { species: "mienfoo", minLevel: 13, maxLevel: 15, weight: 20 },
  { species: "spoink", minLevel: 13, maxLevel: 15, weight: 15 },
  { species: "absol", minLevel: 13, maxLevel: 15, weight: 15 },
  { species: "inkay", minLevel: 14, maxLevel: 15, weight: 15 },
  { species: "zangoose", minLevel: 14, maxLevel: 14, weight: 10 },
  { species: "bagon", minLevel: 14, maxLevel: 15, weight: 5 },
];

const KALOS_ROUTE_9_1: readonly WildEncounterSlot[] = [
  { species: "sandile", minLevel: 15, maxLevel: 17, weight: 40 },
  { species: "hippopotas", minLevel: 15, maxLevel: 17, weight: 40 },
  { species: "helioptile", minLevel: 15, maxLevel: 17, weight: 20 },
];

const KALOS_ROUTE_10_1: readonly WildEncounterSlot[] = [
  { species: "golett", minLevel: 19, maxLevel: 21, weight: 20 },
  { species: "snubbull", minLevel: 19, maxLevel: 21, weight: 20 },
  { species: "sigilyph", minLevel: 19, maxLevel: 21, weight: 15 },
  { species: "houndour", minLevel: 19, maxLevel: 21, weight: 15 },
  { species: "hawlucha", minLevel: 19, maxLevel: 21, weight: 13 },
  { species: "eevee", minLevel: 19, maxLevel: 21, weight: 13 },
  { species: "emolga", minLevel: 19, maxLevel: 20, weight: 5 },
];

const KALOS_ROUTE_11_1: readonly WildEncounterSlot[] = [
  { species: "hariyama", minLevel: 22, maxLevel: 23, weight: 20 },
  { species: "sawk", minLevel: 22, maxLevel: 23, weight: 20 },
  { species: "staravia", minLevel: 22, maxLevel: 23, weight: 20 },
  { species: "stunky", minLevel: 21, maxLevel: 21, weight: 10 },
  { species: "chingling", minLevel: 21, maxLevel: 21, weight: 10 },
  { species: "nidorino", minLevel: 21, maxLevel: 21, weight: 10 },
  { species: "nidorina", minLevel: 21, maxLevel: 21, weight: 5 },
  { species: "dedenne", minLevel: 21, maxLevel: 22, weight: 5 },
];

const KALOS_ROUTE_12_1: readonly WildEncounterSlot[] = [
  { species: "slowpoke", minLevel: 23, maxLevel: 27, weight: 20 },
  { species: "chatot", minLevel: 23, maxLevel: 27, weight: 20 },
  { species: "miltank", minLevel: 25, maxLevel: 27, weight: 20 },
  { species: "tauros", minLevel: 25, maxLevel: 27, weight: 20 },
  { species: "exeggcute", minLevel: 24, maxLevel: 26, weight: 10 },
  { species: "pinsir", minLevel: 25, maxLevel: 27, weight: 5 },
  { species: "pachirisu", minLevel: 23, maxLevel: 26, weight: 5 },
];

const KALOS_ROUTE_13_1: readonly WildEncounterSlot[] = [
  { species: "dugtrio", minLevel: 26, maxLevel: 28, weight: 40 },
  { species: "trapinch", minLevel: 26, maxLevel: 28, weight: 40 },
  { species: "gible", minLevel: 26, maxLevel: 28, weight: 20 },
];

const KALOS_ROUTE_14_1: readonly WildEncounterSlot[] = [
  { species: "quagsire", minLevel: 30, maxLevel: 32, weight: 20 },
  { species: "goomy", minLevel: 30, maxLevel: 32, weight: 15 },
  { species: "skorupi", minLevel: 30, maxLevel: 31, weight: 10 },
  { species: "weepinbell", minLevel: 31, maxLevel: 32, weight: 10 },
  { species: "karrablast", minLevel: 30, maxLevel: 30, weight: 10 },
  { species: "accelgor", minLevel: 30, maxLevel: 30, weight: 10 },
  { species: "carnivine", minLevel: 30, maxLevel: 32, weight: 10 },
  { species: "stunfisk", minLevel: 31, maxLevel: 32, weight: 10 },
  { species: "haunter", minLevel: 31, maxLevel: 31, weight: 5 },
];

const KALOS_ROUTE_15_1: readonly WildEncounterSlot[] = [
  { species: "mightyena", minLevel: 34, maxLevel: 36, weight: 20 },
  { species: "watchog", minLevel: 34, maxLevel: 36, weight: 20 },
  { species: "foongus", minLevel: 34, maxLevel: 35, weight: 20 },
  { species: "skorupi", minLevel: 34, maxLevel: 36, weight: 15 },
  { species: "pawniard", minLevel: 34, maxLevel: 36, weight: 15 },
  { species: "klefki", minLevel: 34, maxLevel: 36, weight: 10 },
];

const KALOS_ROUTE_16_1: readonly WildEncounterSlot[] = [
  { species: "foongus", minLevel: 34, maxLevel: 36, weight: 24 },
  { species: "pumpkaboo", minLevel: 34, maxLevel: 35, weight: 18 },
  { species: "weepinbell", minLevel: 35, maxLevel: 36, weight: 12 },
  { species: "skorupi", minLevel: 34, maxLevel: 35, weight: 12 },
  { species: "floatzel", minLevel: 35, maxLevel: 36, weight: 12 },
  { species: "phantump", minLevel: 35, maxLevel: 35, weight: 12 },
  { species: "klefki", minLevel: 34, maxLevel: 36, weight: 11 },
];

const KALOS_ROUTE_17_1: readonly WildEncounterSlot[] = [
  { species: "delibird", minLevel: 38, maxLevel: 40, weight: 40 },
  { species: "snover", minLevel: 38, maxLevel: 39, weight: 30 },
  { species: "sneasel", minLevel: 38, maxLevel: 40, weight: 29 },
  { species: "abomasnow", minLevel: 40, maxLevel: 40, weight: 1 },
];

const KALOS_ROUTE_18_1: readonly WildEncounterSlot[] = [
  { species: "gurdurr", minLevel: 44, maxLevel: 46, weight: 20 },
  { species: "lairon", minLevel: 44, maxLevel: 46, weight: 20 },
  { species: "torkoal", minLevel: 44, maxLevel: 46, weight: 15 },
  { species: "sandslash", minLevel: 44, maxLevel: 46, weight: 15 },
  { species: "graveler", minLevel: 45, maxLevel: 46, weight: 15 },
  { species: "durant", minLevel: 44, maxLevel: 44, weight: 10 },
  { species: "heatmor", minLevel: 45, maxLevel: 46, weight: 5 },
];

const KALOS_ROUTE_19_1: readonly WildEncounterSlot[] = [
  { species: "quagsire", minLevel: 46, maxLevel: 48, weight: 23 },
  { species: "sliggoo", minLevel: 46, maxLevel: 48, weight: 17 },
  { species: "drapion", minLevel: 46, maxLevel: 48, weight: 13 },
  { species: "weepinbell", minLevel: 46, maxLevel: 48, weight: 10 },
  { species: "karrablast", minLevel: 47, maxLevel: 47, weight: 10 },
  { species: "accelgor", minLevel: 47, maxLevel: 47, weight: 10 },
  { species: "stunfisk", minLevel: 47, maxLevel: 48, weight: 7 },
  { species: "haunter", minLevel: 47, maxLevel: 47, weight: 5 },
  { species: "carnivine", minLevel: 46, maxLevel: 48, weight: 5 },
];

const KALOS_ROUTE_20_1: readonly WildEncounterSlot[] = [
  { species: "foongus", minLevel: 48, maxLevel: 50, weight: 25 },
  { species: "noctowl", minLevel: 48, maxLevel: 50, weight: 20 },
  { species: "gothorita", minLevel: 48, maxLevel: 50, weight: 20 },
  { species: "jigglypuff", minLevel: 48, maxLevel: 50, weight: 15 },
  { species: "trevenant", minLevel: 48, maxLevel: 50, weight: 15 },
  { species: "zoroark", minLevel: 48, maxLevel: 50, weight: 5 },
];

const KALOS_ROUTE_21_1: readonly WildEncounterSlot[] = [
  { species: "floatzel", minLevel: 50, maxLevel: 52, weight: 25 },
  { species: "ursaring", minLevel: 50, maxLevel: 52, weight: 25 },
  { species: "altaria", minLevel: 50, maxLevel: 51, weight: 20 },
  { species: "spinda", minLevel: 50, maxLevel: 52, weight: 20 },
  { species: "scyther", minLevel: 50, maxLevel: 52, weight: 10 },
];

const KALOS_ROUTE_22_1: readonly WildEncounterSlot[] = [
  { species: "litleo", minLevel: 5, maxLevel: 25, weight: 15 },
  { species: "psyduck", minLevel: 6, maxLevel: 26, weight: 15 },
  { species: "bunnelby", minLevel: 5, maxLevel: 6, weight: 10 },
  { species: "azurill", minLevel: 6, maxLevel: 7, weight: 10 },
  { species: "farfetch-d", minLevel: 7, maxLevel: 26, weight: 10 },
  { species: "bibarel", minLevel: 26, maxLevel: 27, weight: 10 },
  { species: "azumarill", minLevel: 25, maxLevel: 26, weight: 10 },
  { species: "bidoof", minLevel: 6, maxLevel: 6, weight: 5 },
  { species: "dunsparce", minLevel: 7, maxLevel: 26, weight: 5 },
  { species: "riolu", minLevel: 6, maxLevel: 26, weight: 5 },
  { species: "diggersby", minLevel: 27, maxLevel: 27, weight: 5 },
];

const SANTALUNE_FOREST_SOUTH: readonly WildEncounterSlot[] = [
  { species: "scatterbug", minLevel: 2, maxLevel: 3, weight: 20 },
  { species: "weedle", minLevel: 2, maxLevel: 3, weight: 20 },
  { species: "fletchling", minLevel: 4, maxLevel: 4, weight: 10 },
  { species: "pansage", minLevel: 4, maxLevel: 4, weight: 10 },
  { species: "pansear", minLevel: 4, maxLevel: 4, weight: 10 },
  { species: "panpour", minLevel: 4, maxLevel: 4, weight: 10 },
  { species: "caterpie", minLevel: 2, maxLevel: 2, weight: 10 },
  { species: "pikachu", minLevel: 3, maxLevel: 4, weight: 6 },
  { species: "kakuna", minLevel: 4, maxLevel: 4, weight: 4 },
];

const CONNECTING_CAVE_EAST: readonly WildEncounterSlot[] = [
  { species: "whismur", minLevel: 13, maxLevel: 15, weight: 30 },
  { species: "meditite", minLevel: 13, maxLevel: 15, weight: 30 },
  { species: "zubat", minLevel: 13, maxLevel: 15, weight: 30 },
  { species: "axew", minLevel: 13, maxLevel: 15, weight: 10 },
];

const REFLECTION_CAVE_WEST: readonly WildEncounterSlot[] = [
  { species: "mr-mime", minLevel: 22, maxLevel: 23, weight: 20 },
  { species: "solosis", minLevel: 22, maxLevel: 23, weight: 20 },
  { species: "roggenrola", minLevel: 21, maxLevel: 22, weight: 20 },
  { species: "chingling", minLevel: 21, maxLevel: 22, weight: 15 },
  { species: "carbink", minLevel: 23, maxLevel: 23, weight: 10 },
  { species: "wobbuffet", minLevel: 22, maxLevel: 22, weight: 10 },
  { species: "sableye", minLevel: 22, maxLevel: 23, weight: 5 },
];

const VICTORY_ROAD_SOUTH: readonly WildEncounterSlot[] = [
  { species: "gurdurr", minLevel: 57, maxLevel: 59, weight: 30 },
  { species: "druddigon", minLevel: 58, maxLevel: 59, weight: 20 },
  { species: "graveler", minLevel: 57, maxLevel: 58, weight: 20 },
  { species: "lickitung", minLevel: 58, maxLevel: 59, weight: 15 },
  { species: "haunter", minLevel: 58, maxLevel: 58, weight: 10 },
  { species: "zweilous", minLevel: 59, maxLevel: 59, weight: 5 },
];

export const KALOS_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
  "glittering-cave": [
    { species: "machop", minLevel: 15, maxLevel: 17, weight: 30 },
    { species: "cubone", minLevel: 15, maxLevel: 16, weight: 20 },
    { species: "rhyhorn", minLevel: 17, maxLevel: 17, weight: 10 },
    { species: "onix", minLevel: 17, maxLevel: 17, weight: 10 },
    { species: "solrock", minLevel: 17, maxLevel: 17, weight: 10 },
    { species: "lunatone", minLevel: 17, maxLevel: 17, weight: 10 },
    { species: "kangaskhan", minLevel: 17, maxLevel: 17, weight: 5 },
    { species: "mawile", minLevel: 15, maxLevel: 16, weight: 5 },
  ],
  "azure-bay": [
    { species: "tentacool", minLevel: 25, maxLevel: 27, weight: 84 },
    { species: "mantyke", minLevel: 27, maxLevel: 27, weight: 15 },
    { species: "lapras", minLevel: 27, maxLevel: 27, weight: 1 },
  ],
  "lost-hotel": [
    { species: "magneton", minLevel: 37, maxLevel: 38, weight: 20 },
    { species: "pawniard", minLevel: 36, maxLevel: 37, weight: 20 },
    { species: "litwick", minLevel: 37, maxLevel: 38, weight: 20 },
    { species: "electrode", minLevel: 37, maxLevel: 38, weight: 20 },
    { species: "klefki", minLevel: 36, maxLevel: 38, weight: 20 },
  ],
  "frost-cavern": [
    { species: "piloswine", minLevel: 38, maxLevel: 39, weight: 20 },
    { species: "bergmite", minLevel: 39, maxLevel: 40, weight: 20 },
    { species: "beartic", minLevel: 39, maxLevel: 40, weight: 20 },
    { species: "jynx", minLevel: 39, maxLevel: 40, weight: 20 },
    { species: "haunter", minLevel: 38, maxLevel: 40, weight: 16 },
    { species: "cryogonal", minLevel: 40, maxLevel: 40, weight: 4 },
  ],
  "terminus-cave": [
    { species: "durant", minLevel: 44, maxLevel: 46, weight: 40 },
    { species: "lairon", minLevel: 45, maxLevel: 46, weight: 20 },
    { species: "sandslash", minLevel: 45, maxLevel: 46, weight: 20 },
    { species: "graveler", minLevel: 44, maxLevel: 46, weight: 20 },
  ],
  "pokemon-village": [
    { species: "gothorita", minLevel: 48, maxLevel: 50, weight: 20 },
    { species: "noctowl", minLevel: 48, maxLevel: 50, weight: 20 },
    { species: "foongus", minLevel: 49, maxLevel: 50, weight: 20 },
    { species: "ditto", minLevel: 48, maxLevel: 50, weight: 15 },
    { species: "jigglypuff", minLevel: 48, maxLevel: 50, weight: 15 },
    { species: "zoroark", minLevel: 48, maxLevel: 50, weight: 10 },
  ],
  "kalos-route-2-1": KALOS_ROUTE_2_1,
  "kalos-route-2-2": KALOS_ROUTE_2_1,
  "kalos-route-3-1": [
    { species: "bunnelby", minLevel: 3, maxLevel: 4, weight: 20 },
    { species: "bidoof", minLevel: 3, maxLevel: 4, weight: 20 },
    { species: "fletchling", minLevel: 3, maxLevel: 5, weight: 20 },
    { species: "pidgey", minLevel: 4, maxLevel: 4, weight: 10 },
    { species: "burmy", minLevel: 5, maxLevel: 5, weight: 10 },
    { species: "azurill", minLevel: 5, maxLevel: 5, weight: 10 },
    { species: "dunsparce", minLevel: 5, maxLevel: 5, weight: 5 },
    { species: "pikachu", minLevel: 4, maxLevel: 5, weight: 5 },
  ],
  "kalos-route-4-1": KALOS_ROUTE_4_1,
  "kalos-route-4-2": KALOS_ROUTE_4_1,
  "kalos-route-4-3": KALOS_ROUTE_4_1,
  "kalos-route-4-4": KALOS_ROUTE_4_1,
  "kalos-route-4-5": KALOS_ROUTE_4_1,
  "kalos-route-5-1": KALOS_ROUTE_5_1,
  "kalos-route-5-2": KALOS_ROUTE_5_1,
  "kalos-route-5-3": KALOS_ROUTE_5_1,
  "kalos-route-5-4": KALOS_ROUTE_5_1,
  "kalos-route-5-5": KALOS_ROUTE_5_1,
  "kalos-route-6-1": KALOS_ROUTE_6_1,
  "kalos-route-6-2": KALOS_ROUTE_6_1,
  "kalos-route-6-3": KALOS_ROUTE_6_1,
  "kalos-route-6-4": KALOS_ROUTE_6_1,
  "kalos-route-7-1": KALOS_ROUTE_7_1,
  "kalos-route-7-2": KALOS_ROUTE_7_1,
  "kalos-route-7-3": KALOS_ROUTE_7_1,
  "kalos-route-8-1": KALOS_ROUTE_8_1,
  "kalos-route-8-2": KALOS_ROUTE_8_1,
  "kalos-route-8-3": KALOS_ROUTE_8_1,
  "kalos-route-8-4": KALOS_ROUTE_8_1,
  "kalos-route-8-5": KALOS_ROUTE_8_1,
  "kalos-route-9-1": KALOS_ROUTE_9_1,
  "kalos-route-9-2": KALOS_ROUTE_9_1,
  "kalos-route-9-3": KALOS_ROUTE_9_1,
  "kalos-route-10-1": KALOS_ROUTE_10_1,
  "kalos-route-10-2": KALOS_ROUTE_10_1,
  "kalos-route-10-3": KALOS_ROUTE_10_1,
  "kalos-route-10-4": KALOS_ROUTE_10_1,
  "kalos-route-11-1": KALOS_ROUTE_11_1,
  "kalos-route-11-2": KALOS_ROUTE_11_1,
  "kalos-route-12-1": KALOS_ROUTE_12_1,
  "kalos-route-12-2": KALOS_ROUTE_12_1,
  "kalos-route-12-3": KALOS_ROUTE_12_1,
  "kalos-route-12-4": KALOS_ROUTE_12_1,
  "kalos-route-13-1": KALOS_ROUTE_13_1,
  "kalos-route-13-2": KALOS_ROUTE_13_1,
  "kalos-route-13-3": KALOS_ROUTE_13_1,
  "kalos-route-13-4": KALOS_ROUTE_13_1,
  "kalos-route-13-5": KALOS_ROUTE_13_1,
  "kalos-route-14-1": KALOS_ROUTE_14_1,
  "kalos-route-14-2": KALOS_ROUTE_14_1,
  "kalos-route-14-3": KALOS_ROUTE_14_1,
  "kalos-route-14-4": KALOS_ROUTE_14_1,
  "kalos-route-14-5": KALOS_ROUTE_14_1,
  "kalos-route-15-1": KALOS_ROUTE_15_1,
  "kalos-route-15-2": KALOS_ROUTE_15_1,
  "kalos-route-15-3": KALOS_ROUTE_15_1,
  "kalos-route-15-4": KALOS_ROUTE_15_1,
  "kalos-route-15-5": KALOS_ROUTE_15_1,
  "kalos-route-15-6": KALOS_ROUTE_15_1,
  "kalos-route-15-7": KALOS_ROUTE_15_1,
  "kalos-route-15-8": KALOS_ROUTE_15_1,
  "kalos-route-16-1": KALOS_ROUTE_16_1,
  "kalos-route-16-2": KALOS_ROUTE_16_1,
  "kalos-route-16-3": KALOS_ROUTE_16_1,
  "kalos-route-16-4": KALOS_ROUTE_16_1,
  "kalos-route-16-5": KALOS_ROUTE_16_1,
  "kalos-route-17-1": KALOS_ROUTE_17_1,
  "kalos-route-17-2": KALOS_ROUTE_17_1,
  "kalos-route-17-3": KALOS_ROUTE_17_1,
  "kalos-route-17-4": KALOS_ROUTE_17_1,
  "kalos-route-18-1": KALOS_ROUTE_18_1,
  "kalos-route-18-2": KALOS_ROUTE_18_1,
  "kalos-route-18-3": KALOS_ROUTE_18_1,
  "kalos-route-18-4": KALOS_ROUTE_18_1,
  "kalos-route-19-1": KALOS_ROUTE_19_1,
  "kalos-route-19-2": KALOS_ROUTE_19_1,
  "kalos-route-19-3": KALOS_ROUTE_19_1,
  "kalos-route-19-4": KALOS_ROUTE_19_1,
  "kalos-route-19-5": KALOS_ROUTE_19_1,
  "kalos-route-20-1": KALOS_ROUTE_20_1,
  "kalos-route-20-2": KALOS_ROUTE_20_1,
  "kalos-route-20-3": KALOS_ROUTE_20_1,
  "kalos-route-21-1": KALOS_ROUTE_21_1,
  "kalos-route-21-2": KALOS_ROUTE_21_1,
  "kalos-route-21-3": KALOS_ROUTE_21_1,
  "kalos-route-22-1": KALOS_ROUTE_22_1,
  "kalos-route-22-2": KALOS_ROUTE_22_1,
  "kalos-route-22-3": KALOS_ROUTE_22_1,
  "kalos-route-22-4": KALOS_ROUTE_22_1,
  "santalune-forest-south": SANTALUNE_FOREST_SOUTH,
  "santalune-forest-2": SANTALUNE_FOREST_SOUTH,
  "santalune-forest-north": SANTALUNE_FOREST_SOUTH,
  "connecting-cave-east": CONNECTING_CAVE_EAST,
  "connecting-cave-2": CONNECTING_CAVE_EAST,
  "connecting-cave-west": CONNECTING_CAVE_EAST,
  "reflection-cave-west": REFLECTION_CAVE_WEST,
  "reflection-cave-2": REFLECTION_CAVE_WEST,
  "reflection-cave-3": REFLECTION_CAVE_WEST,
  "reflection-cave-north": REFLECTION_CAVE_WEST,
  "victory-road-south": VICTORY_ROAD_SOUTH,
  "victory-road-2": VICTORY_ROAD_SOUTH,
  "victory-road-3": VICTORY_ROAD_SOUTH,
  "victory-road-north": VICTORY_ROAD_SOUTH,
};
