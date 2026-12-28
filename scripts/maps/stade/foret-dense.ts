import { VoxelModel } from "../../voxel-model.js";
import {
  foliage,
  limb,
  type Prop,
  paintBark,
  type Ramp,
  shade,
  trunk,
  upwardness,
} from "../../voxel-props/kit.js";
import {
  across,
  type Cells,
  type Ground,
  halfTurn,
  isScattered,
  kit,
  type MapSheet,
  rectangle,
} from "../map-kit.js";

const LEAF = "#ff00ff";
const WOOD = "#ff00fe";
const DEEP: Ramp = ["#174a3c", "#23694a", "#478f55"];
const BARK: Ramp = ["#4a3228", "#6b4833", "#8d6644"];

/** An old tree of the deep forest, six cubes high, moss on the light side of its trunk. */
function ancientTree(seed: number): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 84, 9, WOOD, { seed, roots: 7 });
  const boughs: readonly (readonly [number, number, number, number])[] = [
    [-20, 8, 86, 23],
    [18, 13, 94, 22],
    [5, -19, 90, 23],
    [0, 2, 114, 25],
  ];
  for (const [index, [x, y, z, half]] of boughs.entries()) {
    limb(model, [0, 0, 62], [x, y, z], 6, 3, WOOD);
    foliage(model, [x, y, z], [half, half, half * 0.62], LEAF, {
      seed: seed + index,
      tufts: 14,
      tuft: 9,
    });
  }
  shade(model, LEAF, DEEP, { seed });
  paintBark(model, WOOD, BARK, seed);
  model.paint((x, y, z) => {
    const isBark = z < 30 && Math.hypot(x, y) < 24 && BARK.includes(model.colorAt(x, y, z) ?? LEAF);
    const up = isBark ? upwardness(model, x, y, z) : null;
    return up !== null && up > 0.35 ? "#5f8f3f" : null;
  });
  return model;
}

const ancient = (variant: number): Prop => ({
  id: `foret-dense-ancien-${variant}`,
  name: "Vieil arbre",
  family: "Arbres",
  note: "Six cubes de haut, pour le bord de la forêt.",
  footprint: [1, 1],
  height: 6,
  wind: 0.05,
  build: () => ancientTree(20 + variant * 10),
});
const ANCIENTS = [ancient(1), ancient(2)] as const;

const HERBS = { prop: kit("herbes"), isTallGrass: true } as const;
const ROUND = { prop: kit("arbre-rond") };
const YOUNG = { prop: kit("arbre-petit") };
const FERN = { prop: kit("fougere") };
const BUSH = { prop: kit("buisson") };

/** The forest goes on, denser and higher as it goes away. */
function forest(x: number, y: number, distance: number): Ground {
  const ground = { block: "grass", halves: 2 + Math.min(2, Math.floor(distance / 2.5)) };
  if (distance >= 2 && isScattered(x, y, 2, 3)) {
    return { ...ground, object: { prop: ANCIENTS[(x + y) & 1] ?? ANCIENTS[0] } };
  }
  if (isScattered(x, y, 1, 5)) {
    return { ...ground, object: distance < 2 ? BUSH : ROUND };
  }
  return isScattered(x, y, 1, 11) ? { ...ground, object: FERN } : ground;
}

const WIDTH = 20;
const HEIGHT = 18;
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];
const cells = (...list: readonly (readonly [number, number])[]): Cells[] =>
  list.map(([x, y]) => [{ x, y }]);

export const sheet: MapSheet = {
  id: "foret-dense",
  isShipped: true,
  name: "Forêt Dense",
  place: "Stade de Combat",
  intent:
    "Les hautes herbes partout, cinq clairières reliées par un sentier, et des rangs d'arbres qui coupent la forêt en trois couloirs. On avance à couvert ou on tient une clairière, jamais les deux.",
  replaces: "forest",
  cast: [
    ["bulbasaur", 9, 1, 1, "south"],
    ["scyther", 13, 4, 1, "south"],
    ["pidgeotto", 4, 7, 1, "east"],
    ["pikachu", 10, 16, 0, "north"],
    ["charizard", 9, 12, 0, "north"],
    ["snorlax", 10, 8, 0, "west"],
  ],
  draw: () => ({
    margin: 5,
    around: forest,
    heights: halfTurn([
      "22222222222222222222",
      "22222222222222233222",
      "22222222222222344322",
      "22222222222222344322",
      "22332222222222233222",
      "23443222222222222222",
      "23443222222222222222",
      "22332222222222222222",
      "22222222222222222222",
    ]),
    grounds: halfTurn([
      "     gggggppggg     ",
      "   ggggggppggggggg  ",
      "  ggggggppggggggggg ",
      " gggggggppggggggggg ",
      " ggggggggppggggggggg",
      "ggggggggggppgggggggg",
      "gggggggggppggggggggg",
      "gggggggggppggggggggg",
      " ggggggggppggggggggg",
    ]),
    objects: halfTurn([
      "     hT......Th     ",
      "   hhh.......hhhhh  ",
      "  hhThh.....hhthhhT ",
      " hhhhTtt...ttThhhhh ",
      " Thhhhh......hhhhhhT",
      "hhhhhhbh....hhhhhhhh",
      "Thhh..tth..htthh...h",
      "hh.....th...hb....hh",
      " hh....h.......h..hh",
    ]),
    legend: { h: HERBS, T: ROUND, t: YOUNG, b: BUSH },
    spawns: {
      2: facing(rectangle(7, 0, 6, 2)),
      3: [rectangle(8, 0, 4, 1), rectangle(2, 13, 4, 1), rectangle(14, 13, 4, 1)],
      4: [...facing(rectangle(2, 3, 3, 1)), ...facing(rectangle(15, 3, 3, 1))],
      6: [
        ...facing(rectangle(10, 0, 2, 1)),
        ...facing(rectangle(3, 3, 2, 1)),
        ...facing(rectangle(18, 5, 2, 1)),
      ],
      12: cells([9, 0], [2, 3], [17, 6], [9, 5], [16, 2], [5, 7]).flatMap(facing),
    },
  }),
};
