import { PlaceStyle } from "../packages/core/src/adventure/place-style.js";
import { P16_PALDEA_DIR, PALDEA_FRAME } from "./world-map-frame.js";
import {
  access,
  areaSteps,
  chain,
  type RegionMap,
  road,
  surf,
  tunnel,
  zonePoints,
} from "./world-map-region.js";

const { at } = zonePoints(PALDEA_FRAME);

/** Les zones de Paldea n'ont pas de numéro de route : celui-ci ne sert qu'à réunir leurs étapes. */
export const PALDEA_AREAS = {
  "south-one": 1,
  "south-two": 2,
  "south-three": 3,
  "south-four": 4,
  "south-five": 5,
  "south-six": 6,
  "west-one": 7,
  "west-two": 8,
  "west-three": 9,
  "east-one": 10,
  "east-two": 11,
  "east-three": 12,
  "north-one": 13,
  "north-two": 14,
  "north-three": 15,
  "asado-desert": 16,
  "casseroya-lake": 17,
  "dalizapa-passage": 18,
  "glaseado-mountain": 19,
  "area-zero": 20,
  "poco-path": 21,
  "socarrat-trail": 22,
} as const;

const area = (
  name: keyof typeof PALDEA_AREAS,
  points: readonly (readonly [number, number])[],
): ReturnType<typeof areaSteps> =>
  areaSteps(
    name,
    PALDEA_AREAS[name],
    points.map(([x, y]) => at(x, y)),
  );

/** Les étapes d'une zone, de la `first`-ième à la `last`-ième. */
const steps = (name: keyof typeof PALDEA_AREAS, first: number, last: number): string[] =>
  Array.from({ length: Math.abs(last - first) + 1 }, (_, index) =>
    String(`${name}-${first + Math.sign(last - first) * index}`),
  );

/**
 * La carte de Paldea (plan 333), posée à la main sur le terrain de `build-paldea-terrain`. Les villes viennent de
 * l'esquisse P07c (la péninsule Ibérique), alignées pour des routes en angles droits ; les liaisons, des voisinages que
 * donne chaque page de zone.
 */
export const PALDEA_MAP: RegionMap = {
  name: "Paldea",
  sources: P16_PALDEA_DIR,
  start: "cabo-poco",
  module: "paldea-map.ts",
  constant: "paldeaMap",
  frame: PALDEA_FRAME,
  placeKeys: {},
  townSizes: {},
  removedPlaces: new Set(),
  movedPlaces: {},
  addedSites: [
    { id: "cabo-poco", at: at(757, 1040), size: "village" },
    { id: "los-platos", at: at(757, 930), size: "village" },
    { id: "mesagoza", at: at(757, 810), size: "metropolis" },
    { id: "cortondo", at: at(535, 810), size: "village" },
    { id: "artazon", at: at(1073, 810), size: "town" },
    { id: "levincia", at: at(1157, 608), size: "city" },
    { id: "cascarrafa", at: at(535, 567), size: "city" },
    { id: "porto-marinada", at: at(312, 529), size: "village" },
    { id: "medali", at: at(655, 486), size: "town" },
    { id: "zapapico", at: at(960, 486), size: "village" },
    { id: "montenevera", at: at(826, 284), size: "village" },
    { id: "alfornada", at: at(386, 1000), size: "village" },
    { id: "inlet-grotto", at: at(815, 1003), style: PlaceStyle.Cave },
    { id: "paldea-league", at: at(647, 770), style: PlaceStyle.Tower },
    { id: "glaseado-gym", at: at(725, 366), style: PlaceStyle.Tower },
    { id: "zero-gate", at: at(712, 524), style: PlaceStyle.Ruins },
  ],
  addedSteps: [
    ...area("poco-path", [
      [757, 1003],
      [757, 968],
    ]),
    ...area("south-one", [
      [757, 903],
      [757, 876],
      [757, 849],
    ]),
    ...area("south-two", [
      [717, 810],
      [682, 810],
      [647, 810],
      [612, 810],
      [577, 810],
    ]),
    ...area("south-three", [
      [800, 810],
      [838, 810],
      [876, 810],
      [914, 810],
      [952, 810],
      [990, 810],
      [1030, 810],
    ]),
    ...area("south-four", [
      [712, 930],
      [676, 930],
      [640, 930],
    ]),
    ...area("south-five", [
      [914, 850],
      [914, 890],
      [914, 930],
    ]),
    ...area("south-six", [
      [604, 930],
      [566, 930],
      [528, 930],
    ]),
    ...area("west-one", [
      [535, 772],
      [535, 738],
      [535, 704],
      [535, 670],
      [535, 636],
    ]),
    ...area("asado-desert", [
      [495, 567],
      [460, 567],
      [425, 567],
      [390, 567],
    ]),
    ...area("west-two", [
      [350, 567],
      [312, 567],
    ]),
    ...area("west-three", [
      [575, 567],
      [615, 567],
      [655, 524],
    ]),
    ...area("casseroya-lake", [
      [655, 446],
      [618, 446],
      [580, 446],
      [580, 410],
      [580, 327],
      [525, 327],
      [460, 327],
    ]),
    ...area("socarrat-trail", [
      [460, 205],
      [460, 172],
      [435, 172],
    ]),
    ...area("dalizapa-passage", [
      [700, 486],
      [740, 486],
      [780, 486],
      [820, 486],
      [860, 486],
    ]),
    ...area("east-three", [
      [900, 486],
      [1000, 486],
      [1040, 486],
      [1080, 486],
      [1120, 486],
    ]),
    ...area("east-two", [
      [1157, 520],
      [1157, 556],
      [1157, 660],
    ]),
    ...area("east-one", [
      [1073, 770],
      [1073, 735],
      [1073, 700],
    ]),
    ...area("glaseado-mountain", [
      [780, 446],
      [780, 406],
      [780, 366],
      [780, 326],
      [870, 284],
      [915, 284],
    ]),
    ...area("north-one", [
      [960, 362],
      [960, 324],
      [960, 284],
    ]),
    ...area("north-two", [
      [1000, 324],
      [1040, 324],
      [1080, 324],
    ]),
    ...area("north-three", [
      [826, 238],
      [826, 200],
      [826, 162],
    ]),
    ...area("area-zero", [
      [760, 628],
      [760, 658],
      [760, 688],
    ]),
  ],
  addedLinks: [
    ...chain(road, "cabo-poco", ...steps("poco-path", 1, 2), "los-platos"),
    ...chain(road, "los-platos", ...steps("south-one", 1, 3), "mesagoza"),
    access("poco-path-1", "inlet-grotto"),
    ...chain(road, "mesagoza", ...steps("south-two", 1, 5), "cortondo"),
    access("south-two-3", "paldea-league"),
    ...chain(road, "los-platos", ...steps("south-four", 1, 3), ...steps("south-six", 1, 3)),
    ...chain(road, "mesagoza", ...steps("south-three", 1, 7), "artazon"),
    ...chain(road, "south-three-4", ...steps("south-five", 1, 3)),
    ...chain(road, "cortondo", ...steps("west-one", 1, 5), "cascarrafa"),
    ...chain(road, "cascarrafa", ...steps("asado-desert", 1, 4), ...steps("west-two", 1, 2)),
    road("west-two-2", "porto-marinada"),
    ...chain(road, "cascarrafa", ...steps("west-three", 1, 3), "medali"),
    access("west-three-3", "zero-gate"),
    tunnel("zero-gate", "area-zero-1"),
    ...chain(tunnel, ...steps("area-zero", 1, 3)),
    ...chain(road, "medali", ...steps("casseroya-lake", 1, 4)),
    ...chain(surf, ...steps("casseroya-lake", 4, 7), "socarrat-trail-1"),
    ...chain(road, ...steps("socarrat-trail", 1, 3)),
    ...chain(road, "medali", ...steps("dalizapa-passage", 1, 5), "east-three-1", "zapapico"),
    ...chain(
      road,
      "zapapico",
      ...steps("east-three", 2, 5),
      ...steps("east-two", 1, 2),
      "levincia",
    ),
    ...chain(road, "artazon", ...steps("east-one", 1, 3), "east-two-3", "levincia"),
    ...chain(road, "dalizapa-passage-3", ...steps("glaseado-mountain", 1, 4), "montenevera"),
    access("glaseado-mountain-3", "glaseado-gym"),
    ...chain(road, "montenevera", ...steps("glaseado-mountain", 5, 6), "north-one-3"),
    ...chain(road, "montenevera", ...steps("north-three", 1, 3)),
    ...chain(road, ...steps("north-one", 1, 3)),
    ...chain(road, "north-one-2", ...steps("north-two", 1, 3)),
  ],
  elbows: {
    "west-three-2>west-three-3": [["to", "from"]],
    "east-three-5>east-two-1": [["to", "from"]],
    "east-one-3>east-two-3": [["from", "to"]],
    "casseroya-lake-6>casseroya-lake-7": [["to", "from"]],
    "glaseado-mountain-4>montenevera": [["from", "to"]],
    "zero-gate>area-zero-1": [["to", "from"]],
  },
  bridges: new Set(),
  waterSteps: new Set(["casseroya-lake-5", "casseroya-lake-6", "casseroya-lake-7"]),
  landings: {
    "casseroya-lake-4>casseroya-lake-5": [[at(580, 410), at(580, 357)]],
    "casseroya-lake-7>socarrat-trail-1": [[at(460, 234), at(460, 205)]],
  },
  crossings: [
    {
      name: "alfornada-cavern",
      style: PlaceStyle.Cave,
      ends: ["south-six-3", "alfornada"],
      removed: [],
      corners: [at(386, 930)],
      entrances: {
        mouths: [
          { id: "alfornada-cavern-east", at: at(490, 930) },
          { id: "alfornada-cavern-west", at: at(422, 930) },
        ],
        outside: "road",
      },
      steps: [at(456, 930)],
    },
    {
      name: "tagtree-thicket",
      style: PlaceStyle.Forest,
      ends: ["zapapico", "north-one-1"],
      removed: [],
      corners: [],
      entrances: {
        mouths: [
          { id: "tagtree-thicket-south", at: at(960, 452) },
          { id: "tagtree-thicket-north", at: at(960, 390) },
        ],
        outside: "road",
      },
      steps: [at(960, 421)],
    },
  ],
};
