import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import {
  blob,
  foliage,
  grain,
  limb,
  type Prop,
  paintBark,
  type Ramp,
  randomOf,
  shade,
  trunk,
} from "../../voxel-props/kit.js";
import {
  across,
  type Cells,
  type Ground,
  halfTurn,
  isScattered,
  kit,
  type MapSheet,
  type PlacedObject,
  rectangle,
} from "../map-kit.js";
import { layPiers } from "../pier-kit.js";

const LEAF: VoxelColor = "#ff00ff";
const WOOD: VoxelColor = "#ff00fe";
const WEEPING: Ramp = ["#2f5a4c", "#4b7f55", "#86a85c"];
const BARK: Ramp = ["#3c332f", "#5a4a3e", "#7b6751"];
const PLANKS: Ramp = ["#4f3c33", "#76594a", "#9d7c60"];
const REED: Ramp = ["#6b5a3a", "#9a8450", "#c4ad6c"];
const MOSS = ["#5a7d43", "#7f9c4c"] as const;
const GLOW = ["#ffb84a", "#ffe9a0"] as const;

/** An old willow, five cubes high: a heavy crown on a bent trunk, its curtains almost to the mud. */
function greatWillow(seed: number): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(seed);
  trunk(model, 62, 9, WOOD, { seed, roots: 7, lean: [seed % 2 === 0 ? 7 : -7, 3] });
  const lean = seed % 2 === 0 ? 7 : -7;
  const crowns = [
    [lean, 3, 92, 27],
    [lean - 20, 8, 80, 19],
    [lean + 19, -4, 82, 20],
    [lean + 2, -18, 80, 18],
  ] as const;
  for (const [index, [x, y, z, half]] of crowns.entries()) {
    limb(model, [lean * 0.8, 2, 52], [x, y, z], 5, 3, WOOD);
    foliage(model, [x, y, z], [half, half, half * 0.6], LEAF, { seed: seed + index, tuft: 8 });
  }
  for (let strand = 0; strand < 46; strand++) {
    const angle = strand * 2.39996;
    const reach = 22 + random() * 15;
    const [x, y] = [lean + Math.cos(angle) * reach, Math.sin(angle) * reach];
    const bottom = 20 + random() * 36;
    limb(model, [x * 0.92, y * 0.92, 80], [x, y, bottom], 3, 1.7, LEAF);
  }
  shade(model, LEAF, WEEPING, { seed, light: 0.4, shade: -0.02, rough: 0.5 });
  paintBark(model, WOOD, BARK, seed);
  return model;
}

/** A drowned tree: a bare trunk broken off high up, moss hanging from what is left. */
function drownedTree(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 74, 7, WOOD, { seed: 6, roots: 6, lean: [-6, 2] });
  const boughs = [
    [-2, 0, 40, 26, 6, 62],
    [-4, 1, 52, -30, -6, 76],
    [-5, 2, 60, 10, 18, 92],
    [-5, 2, 66, -10, -16, 100],
    [18, 4, 56, 32, -4, 72],
  ] as const;
  for (const [ax, ay, az, bx, by, bz] of boughs) {
    limb(model, [ax, ay, az], [bx, by, bz], 3.2, 1.2, WOOD);
  }
  paintBark(model, WOOD, ["#4a4348", "#6d646a", "#938a8a"], 6);
  for (const [x, y, z] of [
    [20, 5, 57],
    [12, 3, 51],
    [-20, -4, 68],
    [-26, -5, 72],
    [28, 0, 66],
  ] as const) {
    for (let drop = 0; drop < 10 + ((x + 40) % 7); drop++) {
      const wide = drop < 6 ? 2 : 1;
      model.box(
        [x - wide, y, z - drop],
        [x + wide - 1, y + 1, z - drop],
        MOSS[drop % 5 < 2 ? 1 : 0],
      );
    }
  }
  return model;
}

/** Boards with a vein, a dark gap between two of them. */
function boards(
  model: VoxelModel,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  along: 0 | 1,
  seed: number,
): void {
  for (let x = from[0]; x <= to[0]; x++) {
    for (let y = from[1]; y <= to[1]; y++) {
      for (let z = from[2]; z <= to[2]; z++) {
        const [run, side] = along === 0 ? [x, y] : [y, x];
        const board = Math.floor((side + 200) / 6);
        const isGap = (side + 200) % 6 === 0;
        const vein = grain((run + board * 9) >> 4, board, seed);
        model.set(x, y, z, isGap ? PLANKS[0] : vein > 0.62 ? PLANKS[2] : PLANKS[1]);
      }
    }
  }
}

/** The hut of whoever lives here: on stilts, under a thatch too big for it, a lamp at the door. */
function stiltHut(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-32, 0, 31]) {
    for (const y of [-32, 0, 31]) {
      limb(model, [x * 1.05, y * 1.05, 0], [x, y, 24], 2.6, 2.4, WOOD);
    }
  }
  for (const y of [-32, 31]) {
    limb(model, [-32, y, 4], [0, y, 20], 1.3, 1.3, WOOD);
    limb(model, [31, y, 4], [0, y, 20], 1.3, 1.3, WOOD);
  }
  boards(model, [-36, -36, 24], [35, 35, 27], 0, 4);
  // The walls, set back to leave a deck at the front.
  model.box([-26, -12, 28], [25, 29, 58], PLANKS[1]);
  model.paint((x, y, z) =>
    z >= 28 && z <= 58 && y >= -12
      ? z % 7 === 0
        ? PLANKS[0]
        : grain(x >> 3, y >> 3, z >> 2) > 0.7
          ? PLANKS[2]
          : PLANKS[1]
      : null,
  );
  model.box([-7, -13, 28], [6, -12, 49], PLANKS[0]);
  model.box([-5, -13, 28], [4, -13, 47], "#2c2a30");
  for (const x of [-20, 12]) {
    model.box([x - 1, -13, 36], [x + 8, -13, 47], PLANKS[0]);
    model.box([x, -14, 37], [x + 7, -14, 46], GLOW[0]);
    model.box([x + 1, -14, 39], [x + 6, -14, 45], GLOW[1]);
    model.box([x + 3, -14, 37], [x + 4, -14, 46], PLANKS[0]);
  }
  for (const [x, side] of [
    [-27, -1],
    [26, 1],
  ] as const) {
    model.box([x, 4, 36], [x, 13, 46], GLOW[0]);
    model.box([x, 6, 38], [x, 11, 44], GLOW[1]);
    model.box([x + side, 8, 36], [x + side, 9, 46], PLANKS[0]);
  }
  for (let y = -26; y <= 39; y++) {
    const away = Math.abs(y - 7 + 0.5) / 33;
    const top = 54 + Math.round(38 * (1 - away) ** 0.85);
    for (let x = -34; x <= 33; x++) {
      const ragged = Math.round(grain(x >> 1, y > 7 ? 1 : 0, 5) * 3);
      if (away > 0.96 && ragged === 0) {
        continue;
      }
      for (let z = top - 6; z <= top; z++) {
        const row = Math.floor(Math.abs(y - 7 + 0.5) / 7);
        const tone = grain(x >> 1, row, 8);
        const isEdge = Math.floor(Math.abs(y - 7 + 0.5)) % 7 === 0;
        model.set(x, y, z, isEdge || z < top - 3 ? REED[0] : tone > 0.6 ? REED[2] : REED[1]);
      }
    }
    for (let z = 58; z < top - 5; z++) {
      if (y >= -12 && y <= 29) {
        model.box([-26, y, z], [25, y, z], PLANKS[z % 7 === 0 ? 0 : 1]);
      }
    }
  }
  for (let x = -34; x <= 33; x++) {
    model.box([x, 3, 91], [x, 10, 93], REED[grain(x >> 2, 1, 2) > 0.5 ? 1 : 0]);
  }
  model.paint((x, y, z) =>
    z > 60 && REED.includes(model.colorAt(x, y, z) ?? LEAF) && grain(x >> 3, y >> 2, 21) > 0.8
      ? MOSS[grain(x >> 1, y, 4) > 0.5 ? 1 : 0]
      : null,
  );
  // A ladder down to the water, and the lamp.
  for (const x of [-5, 4]) {
    model.box([x, -39, 0], [x, -38, 34], PLANKS[0]);
  }
  for (let z = 3; z < 26; z += 5) {
    model.box([-4, -39, z], [3, -38, z], PLANKS[2]);
  }
  limb(model, [28, -33, 27], [28, -33, 56], 1.5, 1.3, WOOD);
  limb(model, [28, -33, 55], [20, -33, 57], 1.2, 1, WOOD);
  model.box([18, -35, 45], [22, -31, 53], GLOW[0]);
  model.box([19, -36, 47], [21, -30, 51], GLOW[1]);
  model.box([17, -36, 54], [23, -30, 55], BARK[0]);
  model.box([17, -36, 43], [23, -30, 44], BARK[0]);
  paintBark(model, WOOD, BARK, 2);
  return model;
}

/** A crooked post with a lamp: they mark the way over the boards. */
function lampPost(): VoxelModel {
  const model = new VoxelModel();
  limb(model, [-3, 0, 0], [-4, 1, 40], 2.2, 1.6, WOOD);
  limb(model, [-4, 1, 39], [6, 0, 43], 1.5, 1.1, WOOD);
  model.box([5, 0, 38], [5, 0, 42], BARK[0]);
  model.box([2, -3, 27], [8, 3, 28], BARK[0]);
  model.box([3, -2, 29], [7, 2, 35], GLOW[0]);
  model.box([2, -1, 30], [8, 1, 34], GLOW[1]);
  model.box([4, -3, 30], [6, 3, 34], GLOW[1]);
  model.box([2, -3, 36], [8, 3, 37], BARK[0]);
  blob(model, [-3, 0, 1], [5, 4, 2.4], MOSS[0]);
  paintBark(model, WOOD, BARK, 9);
  return model;
}

/** A trunk fallen across the mud, hollow and green on top; two cells long. */
function mossyLog(): VoxelModel {
  const model = new VoxelModel();
  limb(model, [-22, 1, 6], [21, -1, 7], 7, 6, WOOD);
  limb(model, [6, -2, 9], [12, -9, 17], 2.4, 1.4, WOOD);
  paintBark(model, WOOD, BARK, 4);
  for (const x of [-30, 27]) {
    for (let y = -8; y < 9; y++) {
      for (let z = 0; z < 15; z++) {
        const far = Math.hypot(y + 0.5, z - 6.5);
        for (let step = 0; step < 4; step++) {
          const at = x < 0 ? x + step : x - step;
          if (far < 3.6) {
            model.remove(at, y, z);
          }
        }
      }
    }
  }
  model.paint((x, y, z) =>
    z > 8 && !model.has(x, y, z + 1) && grain(x >> 2, y >> 2, 3) < 0.75
      ? MOSS[grain(x >> 1, y >> 1, 8) > 0.55 ? 1 : 0]
      : null,
  );
  for (const [x, y] of [
    [-12, 3],
    [-7, -2],
    [15, 1],
  ] as const) {
    model.box([x, y, 13], [x + 1, y + 1, 16], "#e8dcc0");
    blob(model, [x + 1, y + 1, 17.5], [3.2, 3.2, 1.8], "#b8584a");
  }
  return model;
}

/** Will-o'-the-wisps: three cold little flames over the water, a paler heart in each. */
function wisps(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, z, size] of [
    [-7, 3, 22, 4.2],
    [6, -4, 32, 3.4],
    [3, 7, 13, 2.8],
  ] as const) {
    blob(model, [x, y, z], [size, size, size], "#5fb8b0");
    blob(model, [x, y, z + size], [size * 0.62, size * 0.62, size * 0.9], "#8fdcc6");
    blob(model, [x + 0.5, y, z + size * 2], [1, 1, 2], "#8fdcc6");
    for (const [dx, dy] of [
      [-1, -1],
      [1, 1],
    ] as const) {
      blob(
        model,
        [x + dx * size * 0.5, y + dy * size * 0.5, z],
        [size * 0.62, size * 0.62, size * 0.62],
        "#d8f6e0",
      );
    }
  }
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  more: Partial<Prop> = {},
): Prop => ({
  id: `tourbiere-${id}`,
  name,
  family: "Marais",
  note: "",
  footprint: [1, 1],
  height,
  build,
  ...more,
});

const WILLOWS = [
  own("saule-1", "Vieux saule", 5, () => greatWillow(4)),
  own("saule-2", "Vieux saule", 5, () => greatWillow(7)),
] as const;
const DROWNED = own("noye", "Arbre noyé", 4, drownedTree);
const HUT = own("cabane", "Cabane sur pilotis", 4, stiltHut);
const LAMP = own("lanterne", "Lanterne", 1.5, lampPost);
const LOG = own("tronc", "Tronc moussu", 0.5, mossyLog, { footprint: [2, 1] });
const WISPS = own("feux", "Feux follets", 1, wisps);

const HERBS: PlacedObject = { prop: kit("herbes"), isTallGrass: true };
const REEDS: PlacedObject = { prop: kit("roseaux") };
const FERN: PlacedObject = { prop: kit("fougere") };
const LILIES: PlacedObject = { prop: kit("nenuphars") };
const GLOWING: PlacedObject = { prop: kit("champignons-lueur") };

const WIDTH = 20;
const HEIGHT = 18;
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];

/** Where the big pieces stand, kept clear of the plants grown by chance. */
const PIECES = [
  { prop: HUT, x: 15, y: -4, turns: 0 },
  { prop: HUT, x: 4, y: HEIGHT + 3, turns: 2 },
  { prop: WILLOWS[0], x: 3, y: -3 },
  { prop: WILLOWS[1], x: 9, y: -4 },
  { prop: WILLOWS[1], x: -3, y: 4 },
  { prop: WILLOWS[0], x: -4, y: 13 },
  { prop: WILLOWS[0], x: 16, y: HEIGHT + 2 },
  { prop: WILLOWS[1], x: 10, y: HEIGHT + 3 },
  { prop: WILLOWS[1], x: WIDTH + 2, y: 13 },
  { prop: WILLOWS[0], x: WIDTH + 3, y: 4 },
  { prop: DROWNED, x: -3, y: -2 },
  { prop: DROWNED, x: -3, y: 9 },
  { prop: DROWNED, x: WIDTH + 2, y: HEIGHT + 1 },
  { prop: DROWNED, x: WIDTH + 2, y: 8 },
  { prop: WISPS, x: -3, y: 6 },
  { prop: WISPS, x: 6, y: -3 },
  { prop: WISPS, x: 13, y: HEIGHT + 3 },
  { prop: WISPS, x: WIDTH + 2, y: 11 },
  { prop: kit("barque"), x: 11.5, y: -3, turns: 0 },
  { prop: kit("barque"), x: 7, y: HEIGHT + 2, turns: 2 },
];

function around(x: number, y: number, distance: number): Ground {
  // Two slow waves crossing: banks with bends, and open water between them.
  const swell = Math.sin(x * 0.85 + y * 0.4) + Math.sin(y * 0.8 - x * 0.45 + 1);
  const isBank = swell > 0.45;
  const isClear = PIECES.every((piece) => Math.hypot(piece.x - x, piece.y - y) > 1.9);
  const isMoored = PIECES.some(
    ({ prop, ...at }) => prop === kit("barque") && Math.hypot(at.x - x, at.y - y) < 1.9,
  );
  if (isMoored) {
    return { block: "water", halves: 2 };
  }
  const ground: Ground = isBank
    ? { block: "grass", halves: 3 }
    : { block: distance > 1.5 && swell < -0.3 ? "water" : "mud", halves: 2 };
  if (!isClear) {
    return ground;
  }
  if (isScattered(x, y, 1, 5)) {
    const plants = isBank ? [FERN, GLOWING, { prop: kit("saule") }] : [REEDS, REEDS, LILIES];
    return { ...ground, object: plants[Math.floor(grain(x, y, 9) * 3)] };
  }
  return ground;
}

export const sheet: MapSheet = {
  id: "tourbiere",
  isShipped: true,
  name: "Tourbière",
  place: "Stade de Combat",
  intent:
    "Un marais sous les saules, des îlots d'herbe et un chemin de planches éclairé par des lanternes. Le chemin est sûr mais tout le monde t'y voit ; couper par la vase va plus droit et empoisonne.",
  replaces: "swamp",
  cast: [
    ["bulbasaur", 9, 1, 1, "south"],
    ["croagunk", 5, 6, 1, "south"],
    ["marill", 12, 6, 1, "south"],
    ["pikachu", 10, 16, 0, "north"],
    ["muk", 13, 12, 0, "north"],
    ["quagsire", 9, 9, 0, "east"],
  ],
  draw: () => {
    const grounds = halfTurn([
      "      gggggggg      ",
      "   QgggggggggggQQ   ",
      "  QggQQggggggQQQggQ ",
      " QggQQQQBBQQQQQggggQ",
      " QgQQQQQBBQQwwQQgggQ",
      "QQQgggQQBBQwwwwQQggQ",
      "QQggggQQBBwwwwwQQQQQ",
      "QQggggBBBBBBwwwQQQQQ",
      "QQQggQQQwBBBwwwQQggQ",
    ]);
    return layPiers(
      {
        margin: 6,
        around,
        grounds,
        heights: grounds.map((line) => line.replace(/[gB]/g, "3").replace(/[Qw]/g, "2")),
        // Written whole: the logs, two cells long, start from their left cell.
        objects: [
          "      ........      ",
          "   ..hh.......h..   ",
          "  .hh..h....h...hh. ",
          " .hh....l.......hhh.",
          " ...............hhh.",
          "...hh......n.....h..",
          "..hh.h.......n......",
          "..h.h........n..T...",
          "..................h.",
          ".h..................",
          "..T...n........h.h..",
          "......n.......h.hh..",
          "..h.....n......hh...",
          ".hhh............... ",
          ".hhh.......l....hh. ",
          " .hh...h....h..hh.  ",
          "   ..h.......hh..   ",
          "      ........      ",
        ],
        legend: {
          h: HERBS,
          n: LILIES,
          l: { prop: LAMP },
          T: { prop: LOG },
        },
        scenery: PIECES,
        spawns: {
          2: facing(rectangle(6, 0, 8, 1)),
          3: [rectangle(8, 0, 4, 1), rectangle(1, 13, 2, 2), rectangle(14, 14, 2, 2)],
          4: [...facing(rectangle(10, 0, 3, 1)), ...facing(rectangle(1, 11, 1, 3))],
          6: [
            ...facing(rectangle(11, 10, 2, 1)),
            ...facing(rectangle(10, 15, 1, 2)),
            ...facing(rectangle(1, 12, 1, 2)),
          ],
          12: [
            rectangle(18, 4, 1, 1),
            rectangle(17, 13, 1, 1),
            rectangle(4, 8, 1, 1),
            rectangle(13, 0, 1, 1),
            rectangle(11, 10, 1, 1),
            rectangle(11, 17, 1, 1),
          ].flatMap(facing),
        },
      },
      { B: "gris" },
    );
  },
};
