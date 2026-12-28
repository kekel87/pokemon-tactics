import { VoxelModel } from "../../voxel-model.js";
import { CREAM } from "../../voxel-props/gyms.js";
import type { Prop } from "../../voxel-props/kit.js";
import {
  across,
  type Cells,
  type Ground,
  halfTurn,
  kit,
  type MapSheet,
  rectangle,
} from "../map-kit.js";

/** The chalk of the court: a ring around the middle and the line between the two halves. */
function courtLines(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -72; x < 72; x++) {
    for (let y = -72; y < 72; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      const isRing = far < 70 && far > 65.5;
      const isHeart = far < 22 && far > 18;
      const isLine = Math.abs(x + 0.5) < 2 && far >= 22 && far <= 66;
      if (isRing || isHeart || isLine) {
        model.set(x, y, 0, CREAM);
      }
    }
  }
  return model;
}

const LINES: Prop = {
  id: "arene-simple-lignes",
  name: "Lignes du terrain",
  family: "Arène",
  note: "",
  footprint: [6, 6],
  height: 0,
  stand: "on",
  build: courtLines,
};
const PLANTER = kit("arene-bac");
const MAST = kit("arene-mat");
const SCREEN = kit("arene-ecran");
const [RED_STAND, BLUE_STAND] = [kit("arene-tribune-rouge"), kit("arene-tribune-bleue")];
const [RED_BANNER, BLUE_BANNER] = [kit("arene-banniere-rouge"), kit("arene-banniere-bleue")];
const [RED_GATE, BLUE_GATE] = [kit("arene-porte-rouge"), kit("arene-porte-bleue")];

const WIDTH = 18;
const HEIGHT = 14;
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];

function around(_x: number, _y: number, distance: number): Ground {
  return { block: distance < 2.3 ? "paving" : "brick", halves: 2 };
}

/** Both long sides, then both ends, each with its gate in the middle. */
const STANDS = [2, 5, 8, 11, 14, 17].flatMap((x, index) => {
  const prop = index < 3 ? BLUE_STAND : RED_STAND;
  return [
    { prop, x: x - 1, y: -4, turns: 0 },
    { prop, x: x - 1, y: HEIGHT + 3, turns: 2 },
  ];
});
const ENDS = [0.5, 3.5, 9.5, 12.5].flatMap((y) => [
  { prop: BLUE_STAND, x: -4, y, turns: 1 },
  { prop: RED_STAND, x: WIDTH + 3, y, turns: 3 },
]);

export const sheet: MapSheet = {
  id: "arene-simple",
  isShipped: true,
  name: "Arène Simple",
  place: "Stade de Combat",
  intent:
    "Un court de stade tout plat devant des tribunes pleines : rien à comprendre avant de jouer. Huit bacs à fleurs bas donnent juste de quoi se cacher d'un tir et apprendre à se placer.",
  replaces: "simple-arena",
  cast: [
    ["pikachu", 3, 6, 0, "east"],
    ["squirtle", 5, 8, 0, "east"],
    ["bulbasaur", 2, 9, 0, "east"],
    ["charmander", 14, 7, 1, "west"],
    ["eevee", 12, 5, 1, "west"],
    ["snorlax", 15, 4, 1, "west"],
  ],
  draw: () => ({
    margin: 6,
    around,
    heights: Array.from({ length: HEIGHT }, () => "2".repeat(WIDTH)),
    grounds: halfTurn([
      "  vvvvvvvvvvvvvv  ",
      " vvvvvvvvvvvvvvvv ",
      "vvggggggggggggggvv",
      "vvggggggggggggggvv",
      "vvggggppppppggggvv",
      "vvgggppppppppgggvv",
      "vvgggppppppppgggvv",
    ]),
    // Written whole: the lines, six cells wide, start from their lower left cell.
    objects: [
      "..................",
      "..................",
      "..................",
      "....b...bb...b....",
      "..................",
      "..................",
      "..................",
      "..................",
      "..................",
      "......l...........",
      "....b...bb...b....",
      "..................",
      "..................",
      "..................",
    ],
    legend: { b: { prop: PLANTER }, l: { prop: LINES } },
    scenery: [
      ...STANDS,
      ...ENDS,
      { prop: BLUE_GATE, x: -5, y: 6.5, turns: 1 },
      { prop: RED_GATE, x: WIDTH + 4, y: 6.5, turns: 3 },
      { prop: SCREEN, x: 8, y: -6, turns: 0 },
      { prop: SCREEN, x: 9, y: HEIGHT + 5, turns: 2 },
      { prop: MAST, x: -4, y: -4, turns: 0 },
      { prop: MAST, x: WIDTH + 3, y: -4, turns: 0 },
      { prop: MAST, x: -4, y: HEIGHT + 3, turns: 2 },
      { prop: MAST, x: WIDTH + 3, y: HEIGHT + 3, turns: 2 },
      ...[-1, HEIGHT].flatMap((y) => [
        { prop: BLUE_BANNER, x: -1, y },
        { prop: RED_BANNER, x: WIDTH, y },
      ]),
      ...[-1, HEIGHT].flatMap((y) =>
        [4, 13].map((x) => ({ prop: kit("projecteur"), x, y, turns: y < 0 ? 0 : 2 })),
      ),
    ],
    spawns: {
      2: facing(rectangle(0, 4, 2, 6)),
      3: [rectangle(7, 0, 4, 1), rectangle(1, 11, 2, 2), rectangle(15, 11, 2, 2)],
      4: [...facing(rectangle(2, 1, 3, 1)), ...facing(rectangle(13, 1, 3, 1))],
      6: [
        ...facing(rectangle(2, 0, 2, 1)),
        ...facing(rectangle(8, 0, 2, 1)),
        ...facing(rectangle(14, 0, 2, 1)),
      ],
      12: [
        rectangle(14, 10, 1, 1),
        rectangle(2, 10, 1, 1),
        rectangle(10, 6, 1, 1),
        rectangle(12, 13, 1, 1),
        rectangle(1, 6, 1, 1),
        rectangle(12, 2, 1, 1),
      ].flatMap(facing),
    },
  }),
};
