// Généré par scripts/build-alola-data.ts, ne pas éditer.
// Rencontres sauvages d'Alola (herbe, grottes et eau), version Soleil. Source : PokeAPI (CSV), relevé du 2026-12-25.
// Le poids est en %.

import type { WildEncounterSlot } from "./wild-encounter";

const PONI_WILDS: readonly WildEncounterSlot[] = [
  { species: "pelipper", minLevel: 40, maxLevel: 43, weight: 23 },
  { species: "yungoos", minLevel: 40, maxLevel: 43, weight: 23 },
  { species: "raticate-alola", minLevel: 40, maxLevel: 43, weight: 23 },
  { species: "granbull", minLevel: 40, maxLevel: 43, weight: 15 },
  { species: "exeggcute", minLevel: 40, maxLevel: 43, weight: 8 },
  { species: "gastrodon", minLevel: 40, maxLevel: 43, weight: 8 },
];

const ALOLA_ROUTE_1_1: readonly WildEncounterSlot[] = [
  { species: "yungoos", minLevel: 2, maxLevel: 13, weight: 18 },
  { species: "rattata-alola", minLevel: 2, maxLevel: 13, weight: 18 },
  { species: "pikipek", minLevel: 2, maxLevel: 13, weight: 11 },
  { species: "magnemite", minLevel: 6, maxLevel: 8, weight: 8 },
  { species: "wingull", minLevel: 5, maxLevel: 7, weight: 8 },
  { species: "ledyba", minLevel: 2, maxLevel: 13, weight: 7 },
  { species: "spinarak", minLevel: 2, maxLevel: 13, weight: 7 },
  { species: "caterpie", minLevel: 2, maxLevel: 13, weight: 6 },
  { species: "meowth-alola", minLevel: 6, maxLevel: 8, weight: 5 },
  { species: "slowpoke", minLevel: 5, maxLevel: 7, weight: 3 },
  { species: "grimer-alola", minLevel: 6, maxLevel: 8, weight: 3 },
  { species: "metapod", minLevel: 3, maxLevel: 13, weight: 3 },
  { species: "bonsly", minLevel: 10, maxLevel: 13, weight: 2 },
  { species: "grubbin", minLevel: 3, maxLevel: 5, weight: 2 },
  { species: "munchlax", minLevel: 10, maxLevel: 13, weight: 1 },
  { species: "pichu", minLevel: 3, maxLevel: 5, weight: 1 },
];

const ALOLA_ROUTE_2_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 7, maxLevel: 10, weight: 21 },
  { species: "meowth-alola", minLevel: 7, maxLevel: 10, weight: 16 },
  { species: "growlithe", minLevel: 7, maxLevel: 10, weight: 11 },
  { species: "cutiefly", minLevel: 7, maxLevel: 10, weight: 11 },
  { species: "yungoos", minLevel: 7, maxLevel: 10, weight: 11 },
  { species: "rattata-alola", minLevel: 7, maxLevel: 10, weight: 11 },
  { species: "abra", minLevel: 7, maxLevel: 10, weight: 11 },
  { species: "drowzee", minLevel: 7, maxLevel: 10, weight: 11 },
];

const ALOLA_ROUTE_3_1: readonly WildEncounterSlot[] = [
  { species: "spearow", minLevel: 9, maxLevel: 12, weight: 40 },
  { species: "mankey", minLevel: 9, maxLevel: 12, weight: 18 },
  { species: "cutiefly", minLevel: 9, maxLevel: 12, weight: 18 },
  { species: "yungoos", minLevel: 9, maxLevel: 12, weight: 9 },
  { species: "rattata-alola", minLevel: 9, maxLevel: 12, weight: 9 },
  { species: "delibird", minLevel: 9, maxLevel: 12, weight: 5 },
];

const ALOLA_ROUTE_4_1: readonly WildEncounterSlot[] = [
  { species: "pikipek", minLevel: 11, maxLevel: 14, weight: 30 },
  { species: "lillipup", minLevel: 11, maxLevel: 14, weight: 22 },
  { species: "mudbray", minLevel: 11, maxLevel: 14, weight: 15 },
  { species: "igglybuff", minLevel: 11, maxLevel: 14, weight: 7 },
  { species: "yungoos", minLevel: 11, maxLevel: 14, weight: 7 },
  { species: "grubbin", minLevel: 11, maxLevel: 14, weight: 7 },
  { species: "rattata-alola", minLevel: 11, maxLevel: 14, weight: 7 },
  { species: "eevee", minLevel: 11, maxLevel: 14, weight: 4 },
];

const ALOLA_ROUTE_5_1: readonly WildEncounterSlot[] = [
  { species: "lillipup", minLevel: 13, maxLevel: 16, weight: 30 },
  { species: "pikipek", minLevel: 13, maxLevel: 16, weight: 20 },
  { species: "fomantis", minLevel: 13, maxLevel: 16, weight: 20 },
  { species: "caterpie", minLevel: 13, maxLevel: 16, weight: 10 },
  { species: "grubbin", minLevel: 13, maxLevel: 16, weight: 10 },
  { species: "metapod", minLevel: 13, maxLevel: 16, weight: 9 },
  { species: "butterfree", minLevel: 13, maxLevel: 16, weight: 1 },
];

const ALOLA_ROUTE_6_1: readonly WildEncounterSlot[] = [
  { species: "pikipek", minLevel: 14, maxLevel: 17, weight: 30 },
  { species: "lillipup", minLevel: 14, maxLevel: 17, weight: 22 },
  { species: "mudbray", minLevel: 14, maxLevel: 17, weight: 7 },
  { species: "igglybuff", minLevel: 14, maxLevel: 17, weight: 7 },
  { species: "yungoos", minLevel: 14, maxLevel: 17, weight: 7 },
  { species: "grubbin", minLevel: 14, maxLevel: 17, weight: 7 },
  { species: "rattata-alola", minLevel: 14, maxLevel: 17, weight: 7 },
  { species: "oricorio-pau", minLevel: 14, maxLevel: 17, weight: 7 },
  { species: "eevee", minLevel: 14, maxLevel: 17, weight: 4 },
];

const ALOLA_ROUTE_7_1: readonly WildEncounterSlot[] = [
  { species: "tentacool", minLevel: 16, maxLevel: 19, weight: 30 },
  { species: "finneon", minLevel: 16, maxLevel: 19, weight: 30 },
  { species: "wingull", minLevel: 16, maxLevel: 19, weight: 20 },
  { species: "pyukumuku", minLevel: 16, maxLevel: 19, weight: 20 },
];

const ALOLA_ROUTE_8_1: readonly WildEncounterSlot[] = [
  { species: "pikipek", minLevel: 17, maxLevel: 20, weight: 23 },
  { species: "yungoos", minLevel: 17, maxLevel: 20, weight: 23 },
  { species: "rattata-alola", minLevel: 17, maxLevel: 20, weight: 23 },
  { species: "salandit", minLevel: 17, maxLevel: 20, weight: 15 },
  { species: "fletchinder", minLevel: 17, maxLevel: 20, weight: 12 },
  { species: "stufful", minLevel: 17, maxLevel: 20, weight: 4 },
];

const ALOLA_ROUTE_10_1: readonly WildEncounterSlot[] = [
  { species: "fearow", minLevel: 24, maxLevel: 27, weight: 20 },
  { species: "yungoos", minLevel: 24, maxLevel: 27, weight: 20 },
  { species: "raticate-alola", minLevel: 24, maxLevel: 27, weight: 20 },
  { species: "ledian", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "ariados", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "skarmory", minLevel: 24, maxLevel: 27, weight: 7 },
  { species: "pancham", minLevel: 24, maxLevel: 27, weight: 7 },
];

const ALOLA_ROUTE_11_1: readonly WildEncounterSlot[] = [
  { species: "ledian", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "ariados", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "pancham", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "pikipek", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "yungoos", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "raticate-alola", minLevel: 24, maxLevel: 27, weight: 13 },
  { species: "paras", minLevel: 24, maxLevel: 27, weight: 7 },
  { species: "morelull", minLevel: 24, maxLevel: 27, weight: 7 },
  { species: "komala", minLevel: 24, maxLevel: 27, weight: 7 },
];

const ALOLA_ROUTE_12_1: readonly WildEncounterSlot[] = [
  { species: "geodude-alola", minLevel: 26, maxLevel: 29, weight: 40 },
  { species: "mudbray", minLevel: 26, maxLevel: 29, weight: 30 },
  { species: "torkoal", minLevel: 26, maxLevel: 29, weight: 20 },
  { species: "elekid", minLevel: 26, maxLevel: 29, weight: 10 },
];

const ALOLA_ROUTE_14_1: readonly WildEncounterSlot[] = [
  { species: "pelipper", minLevel: 28, maxLevel: 31, weight: 23 },
  { species: "yungoos", minLevel: 28, maxLevel: 31, weight: 23 },
  { species: "raticate-alola", minLevel: 28, maxLevel: 31, weight: 23 },
  { species: "snorunt", minLevel: 28, maxLevel: 31, weight: 15 },
  { species: "absol", minLevel: 28, maxLevel: 31, weight: 8 },
  { species: "vulpix-alola", minLevel: 28, maxLevel: 31, weight: 8 },
];

const ALOLA_ROUTE_15_1: readonly WildEncounterSlot[] = [
  { species: "pelipper", minLevel: 30, maxLevel: 33, weight: 38 },
  { species: "yungoos", minLevel: 30, maxLevel: 33, weight: 23 },
  { species: "raticate-alola", minLevel: 30, maxLevel: 33, weight: 23 },
  { species: "slowpoke", minLevel: 30, maxLevel: 33, weight: 15 },
];

const ALOLA_ROUTE_17_1: readonly WildEncounterSlot[] = [
  { species: "fearow", minLevel: 31, maxLevel: 34, weight: 21 },
  { species: "yungoos", minLevel: 31, maxLevel: 34, weight: 21 },
  { species: "raticate-alola", minLevel: 31, maxLevel: 34, weight: 21 },
  { species: "pancham", minLevel: 31, maxLevel: 34, weight: 11 },
  { species: "graveler-alola", minLevel: 31, maxLevel: 34, weight: 7 },
  { species: "ledian", minLevel: 31, maxLevel: 34, weight: 7 },
  { species: "ariados", minLevel: 31, maxLevel: 34, weight: 7 },
  { species: "skarmory", minLevel: 31, maxLevel: 34, weight: 4 },
];

const ALOLA_DIGLETTS_TUNNEL_NORTH: readonly WildEncounterSlot[] = [
  { species: "zubat", minLevel: 19, maxLevel: 22, weight: 70 },
  { species: "diglett-alola", minLevel: 19, maxLevel: 22, weight: 30 },
];

const MOUNT_LANAKILA_BASE: readonly WildEncounterSlot[] = [
  { species: "snorunt", minLevel: 42, maxLevel: 45, weight: 32 },
  { species: "sneasel", minLevel: 42, maxLevel: 45, weight: 21 },
  { species: "golbat", minLevel: 42, maxLevel: 45, weight: 16 },
  { species: "absol", minLevel: 42, maxLevel: 45, weight: 16 },
  { species: "vulpix-alola", minLevel: 42, maxLevel: 45, weight: 16 },
];

export const ALOLA_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
  "ten-carat-hill": [
    { species: "roggenrola", minLevel: 10, maxLevel: 13, weight: 25 },
    { species: "carbink", minLevel: 10, maxLevel: 13, weight: 20 },
    { species: "machop", minLevel: 10, maxLevel: 13, weight: 15 },
    { species: "zubat", minLevel: 10, maxLevel: 13, weight: 15 },
    { species: "rockruff", minLevel: 10, maxLevel: 13, weight: 10 },
    { species: "diglett-alola", minLevel: 10, maxLevel: 13, weight: 10 },
    { species: "spinda", minLevel: 10, maxLevel: 13, weight: 5 },
  ],
  "melemele-sea": [
    { species: "tentacool", minLevel: 15, maxLevel: 18, weight: 40 },
    { species: "finneon", minLevel: 15, maxLevel: 18, weight: 40 },
    { species: "wingull", minLevel: 15, maxLevel: 18, weight: 20 },
  ],
  "hauoli-cemetery": [
    { species: "gastly", minLevel: 7, maxLevel: 10, weight: 38 },
    { species: "misdreavus", minLevel: 7, maxLevel: 10, weight: 23 },
    { species: "drifloon", minLevel: 7, maxLevel: 10, weight: 23 },
    { species: "zubat", minLevel: 7, maxLevel: 10, weight: 15 },
  ],
  "verdant-cavern": [
    { species: "zubat", minLevel: 8, maxLevel: 11, weight: 70 },
    { species: "diglett-alola", minLevel: 8, maxLevel: 11, weight: 30 },
  ],
  "melemele-meadow": [
    { species: "cottonee", minLevel: 9, maxLevel: 12, weight: 30 },
    { species: "cutiefly", minLevel: 9, maxLevel: 12, weight: 30 },
    { species: "oricorio-pom-pom", minLevel: 9, maxLevel: 12, weight: 20 },
    { species: "caterpie", minLevel: 9, maxLevel: 12, weight: 10 },
    { species: "metapod", minLevel: 9, maxLevel: 12, weight: 9 },
    { species: "butterfree", minLevel: 9, maxLevel: 12, weight: 1 },
  ],
  "seaward-cave": [
    { species: "zubat", minLevel: 9, maxLevel: 12, weight: 70 },
    { species: "diglett-alola", minLevel: 9, maxLevel: 12, weight: 30 },
  ],
  "kalae-bay": [
    { species: "wingull", minLevel: 15, maxLevel: 18, weight: 31 },
    { species: "yungoos", minLevel: 15, maxLevel: 18, weight: 23 },
    { species: "rattata-alola", minLevel: 15, maxLevel: 18, weight: 23 },
    { species: "slowpoke", minLevel: 15, maxLevel: 18, weight: 15 },
    { species: "bagon", minLevel: 15, maxLevel: 18, weight: 8 },
  ],
  "hano-beach": [
    { species: "tentacool", minLevel: 21, maxLevel: 24, weight: 30 },
    { species: "finneon", minLevel: 21, maxLevel: 24, weight: 30 },
    { species: "wingull", minLevel: 21, maxLevel: 24, weight: 20 },
    { species: "pyukumuku", minLevel: 21, maxLevel: 24, weight: 20 },
  ],
  "paniola-ranch": [
    { species: "mudbray", minLevel: 12, maxLevel: 15, weight: 50 },
    { species: "lillipup", minLevel: 12, maxLevel: 15, weight: 40 },
    { species: "tauros", minLevel: 12, maxLevel: 15, weight: 5 },
    { species: "miltank", minLevel: 12, maxLevel: 15, weight: 5 },
  ],
  "brooklet-hill": [
    { species: "psyduck", minLevel: 14, maxLevel: 17, weight: 24 },
    { species: "wingull", minLevel: 14, maxLevel: 17, weight: 16 },
    { species: "poliwag", minLevel: 14, maxLevel: 17, weight: 12 },
    { species: "surskit", minLevel: 14, maxLevel: 17, weight: 12 },
    { species: "dewpider", minLevel: 14, maxLevel: 17, weight: 12 },
    { species: "paras", minLevel: 14, maxLevel: 17, weight: 8 },
    { species: "lillipup", minLevel: 14, maxLevel: 17, weight: 8 },
    { species: "morelull", minLevel: 14, maxLevel: 17, weight: 8 },
  ],
  "lush-jungle": [
    { species: "zubat", minLevel: 18, maxLevel: 21, weight: 15 },
    { species: "fomantis", minLevel: 18, maxLevel: 21, weight: 15 },
    { species: "paras", minLevel: 18, maxLevel: 21, weight: 13 },
    { species: "morelull", minLevel: 18, maxLevel: 21, weight: 13 },
    { species: "pikipek", minLevel: 18, maxLevel: 21, weight: 13 },
    { species: "bounsweet", minLevel: 18, maxLevel: 21, weight: 9 },
    { species: "diglett-alola", minLevel: 18, maxLevel: 21, weight: 7 },
    { species: "comfey", minLevel: 18, maxLevel: 21, weight: 3 },
    { species: "passimian", minLevel: 18, maxLevel: 21, weight: 3 },
    { species: "pinsir", minLevel: 18, maxLevel: 21, weight: 2 },
    { species: "caterpie", minLevel: 18, maxLevel: 21, weight: 2 },
    { species: "metapod", minLevel: 18, maxLevel: 21, weight: 2 },
    { species: "bonsly", minLevel: 18, maxLevel: 21, weight: 2 },
  ],
  "wela-volcano-park": [
    { species: "fletchling", minLevel: 16, maxLevel: 19, weight: 30 },
    { species: "salandit", minLevel: 16, maxLevel: 19, weight: 30 },
    { species: "cubone", minLevel: 16, maxLevel: 19, weight: 24 },
    { species: "magby", minLevel: 16, maxLevel: 19, weight: 15 },
    { species: "kangaskhan", minLevel: 16, maxLevel: 19, weight: 1 },
  ],
  "memorial-hill": [
    { species: "gastly", minLevel: 20, maxLevel: 23, weight: 50 },
    { species: "phantump", minLevel: 20, maxLevel: 23, weight: 30 },
    { species: "zubat", minLevel: 20, maxLevel: 23, weight: 20 },
  ],
  "akala-outskirts": [
    { species: "wingull", minLevel: 20, maxLevel: 23, weight: 38 },
    { species: "yungoos", minLevel: 20, maxLevel: 23, weight: 23 },
    { species: "raticate-alola", minLevel: 20, maxLevel: 23, weight: 23 },
    { species: "nosepass", minLevel: 20, maxLevel: 23, weight: 12 },
    { species: "stufful", minLevel: 20, maxLevel: 23, weight: 4 },
  ],
  "malie-garden": [
    { species: "poliwag", minLevel: 24, maxLevel: 27, weight: 14 },
    { species: "ledian", minLevel: 24, maxLevel: 27, weight: 14 },
    { species: "ariados", minLevel: 24, maxLevel: 27, weight: 14 },
    { species: "masquerain", minLevel: 24, maxLevel: 27, weight: 14 },
    { species: "araquanid", minLevel: 24, maxLevel: 27, weight: 14 },
    { species: "meowth-alola", minLevel: 24, maxLevel: 27, weight: 14 },
    { species: "psyduck", minLevel: 24, maxLevel: 27, weight: 7 },
    { species: "cottonee", minLevel: 24, maxLevel: 27, weight: 7 },
  ],
  "mount-hokulani": [
    { species: "fearow", minLevel: 25, maxLevel: 28, weight: 50 },
    { species: "minior", minLevel: 25, maxLevel: 28, weight: 21 },
    { species: "ditto", minLevel: 25, maxLevel: 28, weight: 7 },
    { species: "cleffa", minLevel: 25, maxLevel: 28, weight: 7 },
    { species: "skarmory", minLevel: 25, maxLevel: 28, weight: 7 },
    { species: "beldum", minLevel: 25, maxLevel: 28, weight: 7 },
  ],
  "blush-mountain": [
    { species: "geodude-alola", minLevel: 26, maxLevel: 29, weight: 27 },
    { species: "torkoal", minLevel: 26, maxLevel: 29, weight: 18 },
    { species: "mudbray", minLevel: 26, maxLevel: 29, weight: 18 },
    { species: "elekid", minLevel: 26, maxLevel: 29, weight: 9 },
    { species: "charjabug", minLevel: 26, maxLevel: 29, weight: 9 },
    { species: "turtonator", minLevel: 26, maxLevel: 29, weight: 9 },
    { species: "togedemaru", minLevel: 26, maxLevel: 29, weight: 9 },
  ],
  "haina-desert": [
    { species: "sandile", minLevel: 28, maxLevel: 31, weight: 70 },
    { species: "dugtrio-alola", minLevel: 28, maxLevel: 31, weight: 30 },
  ],
  "thrifty-megamart": [
    { species: "golbat", minLevel: 29, maxLevel: 32, weight: 40 },
    { species: "haunter", minLevel: 29, maxLevel: 32, weight: 40 },
    { species: "klefki", minLevel: 29, maxLevel: 32, weight: 15 },
    { species: "mimikyu", minLevel: 29, maxLevel: 32, weight: 5 },
  ],
  "ulaula-meadow": [
    { species: "cottonee", minLevel: 31, maxLevel: 34, weight: 25 },
    { species: "ribombee", minLevel: 31, maxLevel: 34, weight: 25 },
    { species: "ledian", minLevel: 31, maxLevel: 34, weight: 17 },
    { species: "ariados", minLevel: 31, maxLevel: 34, weight: 17 },
    { species: "oricorio", minLevel: 31, maxLevel: 34, weight: 17 },
  ],
  "exeggutor-island": [
    { species: "exeggcute", minLevel: 40, maxLevel: 43, weight: 40 },
    { species: "pelipper", minLevel: 40, maxLevel: 43, weight: 30 },
    { species: "exeggutor-alola", minLevel: 40, maxLevel: 43, weight: 20 },
    { species: "gastrodon", minLevel: 40, maxLevel: 43, weight: 10 },
  ],
  "poni-wilds": PONI_WILDS,
  "ancient-poni-path": PONI_WILDS,
  "vast-poni-canyon": [
    { species: "boldore", minLevel: 41, maxLevel: 44, weight: 22 },
    { species: "golbat", minLevel: 41, maxLevel: 44, weight: 19 },
    { species: "carbink", minLevel: 41, maxLevel: 44, weight: 17 },
    { species: "dugtrio-alola", minLevel: 41, maxLevel: 44, weight: 13 },
    { species: "machoke", minLevel: 41, maxLevel: 44, weight: 9 },
    { species: "lycanroc", minLevel: 41, maxLevel: 44, weight: 6 },
    { species: "lycanroc-midnight", minLevel: 41, maxLevel: 44, weight: 6 },
    { species: "murkrow", minLevel: 41, maxLevel: 44, weight: 3 },
    { species: "skarmory", minLevel: 41, maxLevel: 44, weight: 3 },
    { species: "jangmo-o", minLevel: 41, maxLevel: 44, weight: 2 },
  ],
  "poni-grove": [
    { species: "toucannon", minLevel: 52, maxLevel: 55, weight: 23 },
    { species: "yungoos", minLevel: 52, maxLevel: 55, weight: 23 },
    { species: "raticate-alola", minLevel: 52, maxLevel: 55, weight: 23 },
    { species: "granbull", minLevel: 52, maxLevel: 55, weight: 15 },
    { species: "pinsir", minLevel: 52, maxLevel: 55, weight: 8 },
    { species: "riolu", minLevel: 52, maxLevel: 55, weight: 8 },
  ],
  "poni-plains": [
    { species: "yungoos", minLevel: 54, maxLevel: 57, weight: 20 },
    { species: "raticate-alola", minLevel: 54, maxLevel: 57, weight: 20 },
    { species: "cottonee", minLevel: 54, maxLevel: 57, weight: 16 },
    { species: "toucannon", minLevel: 54, maxLevel: 57, weight: 12 },
    { species: "tauros", minLevel: 54, maxLevel: 57, weight: 8 },
    { species: "miltank", minLevel: 54, maxLevel: 57, weight: 8 },
    { species: "pelipper", minLevel: 54, maxLevel: 57, weight: 4 },
    { species: "hypno", minLevel: 54, maxLevel: 57, weight: 4 },
    { species: "fearow", minLevel: 54, maxLevel: 57, weight: 4 },
    { species: "mudsdale", minLevel: 54, maxLevel: 57, weight: 4 },
  ],
  "poni-meadow": [
    { species: "cottonee", minLevel: 54, maxLevel: 57, weight: 50 },
    { species: "ribombee", minLevel: 54, maxLevel: 57, weight: 30 },
    { species: "oricorio-sensu", minLevel: 54, maxLevel: 57, weight: 20 },
  ],
  "resolution-cave": [
    { species: "golbat", minLevel: 54, maxLevel: 57, weight: 70 },
    { species: "dugtrio-alola", minLevel: 54, maxLevel: 57, weight: 30 },
  ],
  "poni-gauntlet": [
    { species: "pelipper", minLevel: 56, maxLevel: 59, weight: 23 },
    { species: "yungoos", minLevel: 56, maxLevel: 59, weight: 23 },
    { species: "raticate-alola", minLevel: 56, maxLevel: 59, weight: 23 },
    { species: "granbull", minLevel: 56, maxLevel: 59, weight: 15 },
    { species: "golduck", minLevel: 56, maxLevel: 59, weight: 12 },
    { species: "bewear", minLevel: 56, maxLevel: 59, weight: 4 },
  ],
  "alola-route-1-1": ALOLA_ROUTE_1_1,
  "alola-route-1-2": ALOLA_ROUTE_1_1,
  "alola-route-1-3": ALOLA_ROUTE_1_1,
  "alola-route-1-4": ALOLA_ROUTE_1_1,
  "alola-route-1-5": ALOLA_ROUTE_1_1,
  "alola-route-1-6": ALOLA_ROUTE_1_1,
  "alola-route-1-7": ALOLA_ROUTE_1_1,
  "alola-route-2-1": ALOLA_ROUTE_2_1,
  "alola-route-2-2": ALOLA_ROUTE_2_1,
  "alola-route-2-3": ALOLA_ROUTE_2_1,
  "alola-route-2-4": ALOLA_ROUTE_2_1,
  "alola-route-2-5": ALOLA_ROUTE_2_1,
  "alola-route-3-1": ALOLA_ROUTE_3_1,
  "alola-route-3-2": ALOLA_ROUTE_3_1,
  "alola-route-3-3": ALOLA_ROUTE_3_1,
  "alola-route-3-4": ALOLA_ROUTE_3_1,
  "alola-route-3-5": ALOLA_ROUTE_3_1,
  "alola-route-3-6": ALOLA_ROUTE_3_1,
  "alola-route-4-1": ALOLA_ROUTE_4_1,
  "alola-route-4-2": ALOLA_ROUTE_4_1,
  "alola-route-4-3": ALOLA_ROUTE_4_1,
  "alola-route-4-4": ALOLA_ROUTE_4_1,
  "alola-route-4-5": ALOLA_ROUTE_4_1,
  "alola-route-5-1": ALOLA_ROUTE_5_1,
  "alola-route-5-2": ALOLA_ROUTE_5_1,
  "alola-route-5-3": ALOLA_ROUTE_5_1,
  "alola-route-6-1": ALOLA_ROUTE_6_1,
  "alola-route-6-2": ALOLA_ROUTE_6_1,
  "alola-route-6-3": ALOLA_ROUTE_6_1,
  "alola-route-7-1": ALOLA_ROUTE_7_1,
  "alola-route-7-2": ALOLA_ROUTE_7_1,
  "alola-route-7-3": ALOLA_ROUTE_7_1,
  "alola-route-8-1": ALOLA_ROUTE_8_1,
  "alola-route-8-2": ALOLA_ROUTE_8_1,
  "alola-route-8-3": ALOLA_ROUTE_8_1,
  "alola-route-8-4": ALOLA_ROUTE_8_1,
  "alola-route-10-1": ALOLA_ROUTE_10_1,
  "alola-route-10-2": ALOLA_ROUTE_10_1,
  "alola-route-10-3": ALOLA_ROUTE_10_1,
  "alola-route-11-1": ALOLA_ROUTE_11_1,
  "alola-route-11-2": ALOLA_ROUTE_11_1,
  "alola-route-12-1": ALOLA_ROUTE_12_1,
  "alola-route-12-2": ALOLA_ROUTE_12_1,
  "alola-route-12-3": ALOLA_ROUTE_12_1,
  "alola-route-14-1": ALOLA_ROUTE_14_1,
  "alola-route-14-2": ALOLA_ROUTE_14_1,
  "alola-route-15-1": ALOLA_ROUTE_15_1,
  "alola-route-15-2": ALOLA_ROUTE_15_1,
  "alola-route-15-3": ALOLA_ROUTE_15_1,
  "alola-route-16-1": ALOLA_ROUTE_15_1,
  "alola-route-16-2": ALOLA_ROUTE_15_1,
  "alola-route-17-1": ALOLA_ROUTE_17_1,
  "alola-route-17-2": ALOLA_ROUTE_17_1,
  "alola-digletts-tunnel-north": ALOLA_DIGLETTS_TUNNEL_NORTH,
  "alola-digletts-tunnel-2": ALOLA_DIGLETTS_TUNNEL_NORTH,
  "alola-digletts-tunnel-south": ALOLA_DIGLETTS_TUNNEL_NORTH,
  "mount-lanakila-base": MOUNT_LANAKILA_BASE,
  "mount-lanakila-2": MOUNT_LANAKILA_BASE,
  "mount-lanakila-3": MOUNT_LANAKILA_BASE,
  "mount-lanakila-summit": MOUNT_LANAKILA_BASE,
};
