import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { type Ground, kit, type MapSheet, rectangle } from "../../map-kit.js";
import {
  CORNER_SHOP,
  type Cottage,
  cottage,
  type DrawFront,
  deepen,
  FRONT,
  GREEN_TILES,
  type Lot,
  OCHRE_TILES,
  RED_TILES,
  streetSides,
  type Tones,
} from "../../street-kit.js";

const [WIDTH, HEIGHT] = [20, 12];
const BARK_TILES: Tones = ["#5f4130", "#8a5f43", "#b98a5e"];
const CREAM = ["#f6e8c9", "#e2cda6"] as const;
const PALE = ["#f7f3ea", "#dcdcd8"] as const;
const LOG_END = "#e3b57c";

const KILN_STONE: Ramp = ["#6a625c", "#92877b", "#b8ada0"];
/** The kiln goes in by steps: half its width, how far it stands out, and where each step ends. */
const KILN_STEPS = [
  [35, 5, 8],
  [31, 3, 40],
  [25, 1, 54],
  [18, 0, 66],
] as const;

/** The charcoal burner: a kiln of cut stone in steps, its red mouth and its chimney, a lean-to full of logs. */
const kiln: DrawFront = (model, left, cells) => {
  const right = left + cells * 24 - 1;
  const middle = left + 38;
  let from = 0;
  for (const [half, out, to] of KILN_STEPS) {
    for (let x = -half; x < half; x++) {
      for (let z = from; z < to; z++) {
        const course = z >> 3;
        const block = Math.floor((x + 48 + (course % 2) * 7) / 14);
        const isJoint = z % 8 === 0 || (x + 48 + (course % 2) * 7) % 14 === 0;
        const isLight = grain(block, course, 4) > 0.6;
        const tone = isJoint ? KILN_STONE[0] : isLight ? KILN_STONE[2] : KILN_STONE[1];
        model.box([middle + x, FRONT - out, z], [middle + x, 11, z], tone);
      }
    }
    // Each step ends with a ledge of pale slabs.
    model.box([middle - half - 1, FRONT - out - 1, to - 2], [middle + half, 11, to], KILN_STONE[2]);
    from = to + 1;
  }
  for (const x of [-31, 24]) {
    model.box([middle + x, FRONT - 7, 0], [middle + x + 6, FRONT, 32], KILN_STONE[1]);
    model.box([middle + x - 1, FRONT - 8, 33], [middle + x + 7, FRONT, 36], KILN_STONE[2]);
    model.box([middle + x - 1, FRONT - 8, 0], [middle + x + 7, FRONT, 5], KILN_STONE[0]);
  }
  model.box([middle - 10, 0, 67], [middle + 9, 11, 96], KILN_STONE[1]);
  model.box([middle - 10, 0, 80], [middle + 9, 11, 81], KILN_STONE[0]);
  model.box([middle - 12, -2, 93], [middle + 11, 11, 98], KILN_STONE[2]);
  model.box([middle - 7, 3, 98], [middle + 6, 8, 98], "#2b2230");
  const sheet = new WallSheet(model, FRONT - 3);
  // The mouth: straight jambs, a lintel cut at both corners, an iron grate before the fire.
  const isCut = (a: number, b: number, width: number, height: number, cut: number): boolean =>
    Math.min(a, width - 1 - a) + (height - 1 - b) < cut;
  sheet.rect(middle - 18, 0, 36, 34, (a, b) => (isCut(a, b, 36, 34, 9) ? null : KILN_STONE[2]), 3);
  sheet.rect(
    middle - 13,
    4,
    26,
    25,
    (a, b) => {
      if (isCut(a, b, 26, 25, 7)) {
        return null;
      }
      const flame = 9 + Math.abs(((a * 3) % 14) - 7) + grain(a >> 2, 2, 6) * 5;
      return b < flame * 0.5 ? "#ffe08a" : b < flame ? "#f58b3c" : "#43292a";
    },
    3,
  );
  for (let x = -11; x <= 11; x += 5) {
    model.box([middle + x, FRONT - 7, 4], [middle + x, FRONT - 7, 13], "#35333f");
  }
  model.box([middle - 13, FRONT - 7, 13], [middle + 12, FRONT - 7, 14], "#35333f");
  // The lean-to.
  const shed = middle + 40;
  model.box([shed, 6, 0], [right - 3, 11, 44], "#7d5236");
  for (let row = 0; row < 5; row++) {
    for (let x = shed + 6 + (row % 2) * 4; x < right - 8; x += 8) {
      blob(model, [x, 0, 4 + row * 7], [4, 5, 4], "#6b4a35");
      model.box([x - 2, -5, 2 + row * 7], [x + 1, -5, 5 + row * 7], LOG_END);
    }
  }
  for (const x of [shed, right - 5]) {
    model.box([x, FRONT, 0], [x + 2, FRONT + 2, 46], "#8a5636");
  }
  for (let y = FRONT - 5; y <= 11; y++) {
    const z = 45 + Math.round((y - FRONT + 5) * 0.7);
    for (let x = shed - 3; x <= right - 1; x++) {
      model.box(
        [x, y, z],
        [x, y, z + 2],
        (x - shed + 60) % 8 === 0 ? BARK_TILES[0] : BARK_TILES[1],
      );
    }
  }
  deepen(model, left, cells);
};

/** The ball maker: a cottage, its big half red sign, apricorns drying under the eave. */
const ballMaker: DrawFront = (model, left, cells) => {
  cottage(model, left, cells, {
    roof: BARK_TILES,
    plaster: CREAM,
    door: 14,
    doorColor: "#5b9f6a",
    windows: [60, 88],
    chimney: 14,
  });
  const sheet = new WallSheet(model, FRONT - 7);
  sheet.ball(left + 25, 55, 13, "#e2403a", 1);
  const dried: readonly VoxelColor[] = ["#e2504a", "#f2c14e", "#5fb6e8", "#7ccf7a", "#f29fb4"];
  for (let i = 0; i < 9; i++) {
    const x = left + 52 + i * 7;
    model.box([x, FRONT - 3, 38], [x, FRONT - 3, 42], "#8a5636");
    blob(model, [x + 0.5, FRONT - 2.5, 37], [2.6, 2.6, 2.8], dried[i % dried.length] ?? "#e2504a");
  }
};

/** The way to the forest: two old trunks, a rope between them and paper streamers. */
const forestGate: DrawFront = (model, left, cells) => {
  const right = left + cells * 24 - 1;
  for (const x of [left + 8, right - 8]) {
    limb(model, [x, 2, 0], [x, 2, 66], 7, 5, "#7a5238");
    limb(model, [x, 2, 0], [x - 9, -5, 0], 3, 2, "#7a5238");
    limb(model, [x, 2, 0], [x + 9, -4, 0], 3, 2, "#7a5238");
  }
  for (let x = left + 8; x <= right - 8; x++) {
    const share = (x - left - 8) / (right - left - 16);
    const z = 50 - Math.round(12 * Math.sin(share * Math.PI));
    model.box([x, -2, z], [x, 0, z + 2], (x >> 1) % 3 === 0 ? "#c9a25a" : "#ecd08a");
    if ((x - left) % 14 > 9) {
      model.box([x, -3, z - 9 + (x % 2)], [x, -3, z - 1], "#fffaf0");
    }
  }
};

const FRONTS: Readonly<Record<"y-min" | "x-min" | "y-max" | "x-max", readonly Lot[]>> = {
  "y-min": [
    { kind: "own", cells: 5, draw: ballMaker },
    { kind: "hedge", cells: 1 },
    { kind: "care", cells: 5 },
    { kind: "hedge", cells: 1 },
    { kind: "shop", cells: 4, look: CORNER_SHOP },
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: GREEN_TILES,
        plaster: PALE,
        storeys: 2,
        door: 36,
        doorColor: "#7d5236",
        windows: [14, 66],
      },
    },
  ],
  "x-min": [
    { kind: "grove", cells: 2 },
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: OCHRE_TILES,
        plaster: CREAM,
        door: 56,
        doorColor: "#a8363a",
        windows: [20],
        shutters: "#5b9f6a",
        dormer: 52,
      },
    },
    { kind: "gate", cells: 3 },
    { kind: "hedge", cells: 1 },
    { kind: "grove", cells: 2 },
  ],
  "x-max": [
    { kind: "grove", cells: 4 },
    { kind: "own", cells: 4, draw: forestGate },
    { kind: "grove", cells: 4 },
  ],
  "y-max": [
    { kind: "own", cells: 6, draw: kiln },
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: RED_TILES,
        plaster: PALE,
        door: 14,
        doorColor: "#4f83bb",
        windows: [58],
        shutters: "#a8363a",
        dormer: 54,
      },
    },
    { kind: "hedge", cells: 2 },
    {
      kind: "inn",
      cells: 5,
      look: {
        roof: BARK_TILES,
        plaster: CREAM,
        storeys: 2,
        door: 50,
        doorColor: "#5b9f6a",
        windows: [16, 90],
        isLit: true,
        chimney: 96,
      },
    },
    { kind: "grove", cells: 3 },
  ],
};

/** Logs under a rope, two cells. */
function logPile(): VoxelModel {
  const model = new VoxelModel();
  for (const [row, count] of [5, 4, 3].entries()) {
    for (let i = 0; i < count; i++) {
      const y = (i - (count - 1) / 2) * 4.4 * 0.95;
      const z = 3 + row * 4.6;
      const long = 19 + Math.floor(grain(row, i, 2) * 4);
      for (let x = -long; x <= long; x++) {
        const isEnd = Math.abs(x) === long;
        const bark = grain(x >> 3, i, row) > 0.7 ? "#94633f" : "#7a5238";
        blob(model, [x + 0.5, y, z], [0.6, 2.7, 2.7], isEnd ? LOG_END : bark);
      }
    }
  }
  for (const x of [-10, 9]) {
    for (let y = -11; y <= 11; y++) {
      const z = Math.round(15.5 - Math.max(0, Math.abs(y) - 3) * 1.25);
      model.box([x, y, Math.max(0, z - 1)], [x + 1, y, Math.max(0, z)], "#ecd08a");
    }
  }
  return model;
}

/** A hand cart of charcoal, two cells. */
function cart(): VoxelModel {
  const model = new VoxelModel();
  model.box([-14, -7, 9], [12, 6, 10], "#8a5636");
  for (const y of [-8, 6]) {
    model.box([-15, y, 10], [13, y + 1, 17], "#a5683f");
    model.box([-15, y, 17], [13, y + 1, 17], "#c98a52");
  }
  for (const x of [-15, 12]) {
    model.box([x, -7, 10], [x + 1, 6, 17], "#a5683f");
  }
  for (let i = 0; i < 26; i++) {
    const at = [(grain(i, 1, 3) - 0.5) * 22, (grain(i, 2, 3) - 0.5) * 10] as const;
    const z = 14 + (1 - Math.abs(at[0]) / 14) * 6;
    blob(model, [at[0], at[1], z], [3, 3, 2.6], i % 4 === 0 ? "#6a6472" : "#403c4a");
  }
  for (const y of [-10, 8]) {
    for (let x = -9; x <= 9; x++) {
      for (let z = 0; z <= 18; z++) {
        const far = Math.hypot(x, z - 9);
        if (far < 9.5 && (far > 7 || far < 2.5 || Math.abs(x) < 1 || Math.abs(z - 9) < 1)) {
          model.box([x - 1, y, z], [x - 1, y + 1, z], far > 7 ? "#5f4130" : "#c98a52");
        }
      }
    }
  }
  for (const y of [-6, 5]) {
    limb(model, [13, y, 11], [22, y, 8], 1, 1, "#8a5636");
  }
  model.box([20, -5, 0], [21, -5, 7], "#8a5636");
  return model;
}

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `rue-ecorcia-${id}`,
  name,
  family: "Village",
  note: "",
  footprint: [2, 1],
  height,
  build,
});
const [LONG, DEEP] = [4, 2];

/** A house of the second row, in the middle of its cells. */
function house(look: Cottage): VoxelModel {
  const drawn = new VoxelModel();
  cottage(drawn, (-LONG * 24) / 2, LONG, look);
  const model = new VoxelModel();
  for (const [x, y, z] of drawn.positions()) {
    model.set(x, y - 12, z, drawn.colorAt(x, y, z) ?? "#8a5636");
  }
  return model;
}

const houseProp = (name: string, look: Cottage): Prop => ({
  id: `rue-ecorcia-maison-${name}`,
  name: "Maison",
  family: "Façades",
  note: "",
  footprint: [LONG, DEEP],
  height: 4,
  build: () => house(look),
});

const PLASTER = ["#f6e8c9", "#e2cda6"] as const;
const [OCHRE, RED, BARK, GREEN] = [
  houseProp("ocre", {
    roof: OCHRE_TILES,
    plaster: PLASTER,
    storeys: 2,
    door: 14,
    doorColor: "#7d5236",
    windows: [58],
    chimney: 70,
  }),
  houseProp("rouge", {
    roof: RED_TILES,
    plaster: PLASTER,
    door: 56,
    doorColor: "#4f83bb",
    windows: [18],
    chimney: 20,
  }),
  houseProp("ecorce", {
    roof: BARK_TILES,
    plaster: PLASTER,
    storeys: 2,
    door: 36,
    doorColor: "#a8363a",
    windows: [12, 66],
  }),
  houseProp("verte", {
    roof: GREEN_TILES,
    plaster: PLASTER,
    door: 14,
    doorColor: "#7d5236",
    windows: [58],
    chimney: 64,
  }),
];

/** First cell of each house, its left and bottom one, on the row behind the fronts. */
const NORTH = -4;
const SOUTH = HEIGHT + 4;
const WEST = -5;
const EAST = WIDTH + 3;
const HOUSES = [
  { prop: OCHRE, x: 0, y: NORTH, turns: 0 },
  { prop: GREEN, x: 5, y: NORTH, turns: 0 },
  { prop: BARK, x: 10, y: NORTH, turns: 0 },
  { prop: RED, x: 15, y: NORTH, turns: 0 },
  { prop: RED, x: 1, y: SOUTH, turns: 2 },
  { prop: OCHRE, x: 6, y: SOUTH, turns: 2 },
  { prop: GREEN, x: 11, y: SOUTH, turns: 2 },
  { prop: BARK, x: 16, y: SOUTH, turns: 2 },
  { prop: BARK, x: WEST, y: 4, turns: 1 },
  { prop: GREEN, x: WEST, y: 10, turns: 1 },
  { prop: OCHRE, x: EAST, y: 4, turns: 3 },
  { prop: RED, x: EAST, y: 10, turns: 3 },
];

const isBuilt = (x: number, y: number): boolean =>
  HOUSES.some((home) => {
    const [wide, deep] = home.turns % 2 === 0 ? [LONG, DEEP] : [DEEP, LONG];
    return x >= home.x && x < home.x + wide && y <= home.y && y > home.y - deep;
  });

/** The village goes on: a lane behind the fronts, a second row of houses, trees between and behind. */
function village(x: number, y: number, distance: number): Ground {
  if (distance <= 2.3 || isBuilt(x, y)) {
    return { block: "packed-dirt", halves: 2 };
  }
  const tree = grain(x, y, 5) > 0.6 ? "arbre-large" : "arbre-rond";
  return {
    block: "grass",
    halves: 2,
    object: { prop: kit(grain(x, y, 9) > 0.35 ? tree : "buisson") },
  };
}

const { walls, scenery } = streetSides("rue-ecorcia", [WIDTH, HEIGHT], FRONTS);

export const sheet: MapSheet = {
  id: "rue-ecorcia",
  name: "Rue d'Écorcia",
  region: "Johto",
  place: "Écorcia, le village des charbonniers, entre le Puits Ramoloss et le Bois aux Chênes.",
  intent:
    "Une vraie rue de village, avec des maisons à la taille des dresseurs. On se bat autour du puits, sur la place un peu plus haute, ou on contourne par les jardins derrière les charrettes et les tas de bois.",
  cast: [
    ["cyndaquil", 3, 6, 0, "east"],
    ["pikachu", 5, 4, 0, "east"],
    ["slowpoke", 9, 7, 0, "north"],
    ["scyther", 14, 5, 1, "west"],
    ["weezing", 13, 8, 1, "west"],
    ["beedrill", 15, 6, 1, "west"],
  ],
  draw: () => ({
    margin: 7,
    around: village,
    heights: Array.from({ length: HEIGHT }, (_, y) =>
      y >= 3 && y <= 8 ? "22222223333332222222" : "2".repeat(WIDTH),
    ),
    grounds: [
      "PPPPPPPPPPPPPPPPPPPP",
      "PggggPggPPggPgggggPP",
      "PggggPggPPggPggggggP",
      "PggggPgvvvvvvggggggP",
      "PggggPPvvvvvvPggggPP",
      "PPPPPPPvvvvvvPPPPPPP",
      "PPPPPPPvvvvvvPPPPPPP",
      "PPggggPvvvvvvPPggggP",
      "PggggggvvvvvvgPggggP",
      "PgggggggPPgggggPgggP",
      "PPgggggPPgggggggPgPP",
      "PPPPPPPPPPPPPPPPPPPP",
    ],
    // Written whole: a long object starts from its left cell.
    objects: [
      "....................",
      "..a............f.a..",
      ".............e......",
      "...w...l............",
      "....................",
      ".........u..........",
      "....................",
      "....................",
      "............l...c...",
      ".....f..............",
      "..a...........w..a..",
      "....................",
    ],
    legend: {
      a: { prop: kit("arbre-baies") },
      f: { prop: kit("buisson-baies") },
      e: { prop: kit("etal") },
      w: { prop: own("bois", "Tas de bois", 1, logPile) },
      c: { prop: own("charrette", "Charrette de charbon", 1, cart) },
      l: { prop: kit("lampadaire") },
      u: { prop: kit("puits") },
    },
    scenery: [...scenery, ...HOUSES],
    walls,
    spawns: { 2: [rectangle(0, 4, 3, 4), rectangle(17, 4, 3, 4)] },
  }),
};
