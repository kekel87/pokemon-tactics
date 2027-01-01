import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { litGlass } from "../../../voxel-parts.js";
import { blob, grain, type Prop } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { type Ground, kit, type MapSheet, mirrored, rectangle } from "../../map-kit.js";
import {
  BACK,
  BLUE_TILES,
  backHouse,
  backRow,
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
  type Shop,
  streetSides,
  type Tones,
} from "../../street-kit.js";

const ID = "place-de-ville";
const [WIDTH, HEIGHT] = [16, 14];
const CREAM = ["#f6e8c9", "#e2cda6"] as const;
const PALE = ["#f7f3ea", "#dcdcd8"] as const;
const ROSE = ["#f3d3c0", "#dfb29c"] as const;
const SLATE: Tones = ["#3f4d6b", "#5a6c90", "#8c9dbd"];
const CUT_STONE: Tones = ["#a39a8a", "#cfc6b2", "#ece4d0"];
const GOLD = "#e3b04b";
const GLASS = litGlass(["#7cc0e4", "#d3f0fc", "#5c9fc9"] as const);
const PETALS: readonly VoxelColor[] = ["#e2504a", "#f7cf57", "#fff7e6", "#f29fb4"];

/** Slates going up to a ridge from all four sides, over a box as deep as it is drawn. */
function hipped(
  model: VoxelModel,
  [from, to, front, back]: readonly [number, number, number, number],
  bottom: number,
  rise: number,
  run: number,
): void {
  for (let step = 0; step < rise; step++) {
    const inset = Math.round((step / rise) * run);
    if (from + inset > to - inset || front + inset > back - inset) {
      return;
    }
    const tone = step % 6 === 0 ? SLATE[0] : step % 6 === 5 ? SLATE[2] : SLATE[1];
    model.box(
      [from + inset, front + inset, bottom + step],
      [to - inset, back - inset, bottom + step],
      tone,
    );
  }
}

/** The clock over the roof, on the four sides of its tower. */
function clockTower(model: VoxelModel, middle: number): void {
  const [half, base, top] = [15, 70, 124];
  const centre = BACK;
  for (let z = base; z < top; z++) {
    const isBand = z === 96 || z === 97 || z > top - 4;
    const wide = isBand ? half + 1 : half;
    model.box(
      [middle - wide, centre - wide, z],
      [middle + wide - 1, centre + wide, z],
      isBand ? CUT_STONE[2] : PALE[0],
    );
  }
  for (let u = -11; u < 11; u++) {
    for (let v = -11; v < 11; v++) {
      const far = Math.hypot(u + 0.5, v + 0.5);
      if (far > 10.5) {
        continue;
      }
      const isHand =
        (Math.abs(u + 0.5) < 1 && v >= 0 && v < 8) || (Math.abs(v + 0.5) < 1 && u >= 0 && u < 6);
      const tone = far > 8.8 ? GOLD : isHand ? "#3b4252" : "#fffaf0";
      const z = 110 + v;
      model.set(middle + u, centre - half - 1, z, tone);
      model.set(middle - 1 - u, centre + half + 1, z, tone);
      model.set(middle + half, centre - u, z, tone);
      model.set(middle - half - 1, centre + u, z, tone);
    }
  }
  hipped(
    model,
    [middle - half - 3, middle + half + 2, centre - half - 3, centre + half + 3],
    top,
    30,
    17,
  );
  model.box([middle - 1, centre - 1, top + 30], [middle, centre, top + 40], GOLD);
  blob(model, [middle, centre, top + 41], [2.6, 2.6, 2.6], GOLD);
}

/** The town hall: a porch on four columns, tall windows, a slate roof and the clock of the town. */
const townHall: DrawFront = (model, left, cells) => {
  const [from, to] = [left + 4, left + cells * 24 - 5];
  const middle = left + cells * 12;
  for (let z = 0; z < 66; z++) {
    const isBand = z === 34 || z === 35 || z > 61;
    const tone = z < 8 ? CUT_STONE[0] : isBand ? CUT_STONE[2] : PALE[0];
    model.box([from, FRONT, z], [to, BACK, z], tone);
  }
  for (const x of [from, to - 5]) {
    for (let z = 8; z < 62; z++) {
      model.box([x, FRONT - 1, z], [x + 5, FRONT, z], CUT_STONE[z % 8 < 4 ? 1 : 2]);
    }
  }
  deepen(model, left, cells);
  hipped(model, [from - 3, to + 3, FRONT - 4, 2 * BACK + 5 - FRONT], 66, 22, 24);
  clockTower(model, middle);
  const sheet = new WallSheet(model, FRONT);
  for (const u of [from + 12, from + 32, to - 45, to - 25]) {
    sheet.window(u, 14, 13, 17, CUT_STONE[2], GLASS);
    sheet.window(u, 41, 13, 16, CUT_STONE[2], GLASS);
    sheet.rect(u - 2, 37, 17, 2, "#3f9a45", 3);
    sheet.rect(u - 2, 39, 17, 1, (a) => PETALS[(a >> 1) % PETALS.length] ?? GOLD, 3);
  }
  sheet.rect(middle - 12, 0, 24, 30, CUT_STONE[0], 1);
  sheet.rect(
    middle - 10,
    0,
    20,
    28,
    (a, b) => {
      const leaf = a % 10;
      return leaf < 1 || b > 26 ? "#5a3a2a" : b > 14 && leaf > 2 && leaf < 8 ? GLASS[1] : "#8a5636";
    },
    2,
  );
  // The porch: two steps, four columns, a triangle over them.
  model.box([middle - 26, FRONT - 6, 0], [middle + 25, FRONT - 1, 1], CUT_STONE[2]);
  for (const x of [-24, -14, 11, 21]) {
    model.box([middle + x, FRONT - 5, 2], [middle + x + 2, FRONT - 3, 34], CUT_STONE[2]);
    model.box([middle + x - 1, FRONT - 6, 2], [middle + x + 3, FRONT - 2, 4], CUT_STONE[1]);
    model.box([middle + x - 1, FRONT - 6, 33], [middle + x + 3, FRONT - 2, 34], CUT_STONE[1]);
  }
  model.box([middle - 27, FRONT - 6, 35], [middle + 26, FRONT - 1, 38], CUT_STONE[2]);
  for (let step = 0; step < 16; step++) {
    const half = 27 - Math.round(step * 1.6);
    const isRim = step > 13;
    model.box(
      [middle - half, FRONT - 6, 39 + step],
      [middle + half - 1, FRONT - 1, 39 + step],
      isRim ? SLATE[1] : CUT_STONE[1],
    );
    model.box(
      [middle - half - 1, FRONT - 7, 39 + step],
      [middle - half + 1, FRONT - 1, 39 + step],
      SLATE[1],
    );
    model.box(
      [middle + half - 2, FRONT - 7, 39 + step],
      [middle + half, FRONT - 1, 39 + step],
      SLATE[1],
    );
  }
  sheet.ball(middle, 45, 5, "#d6504a", 7);
};

const CUP = [
  "...#..#...",
  "..#..#....",
  "..........",
  ".#######..",
  ".########.",
  ".#######.#",
  ".########.",
  "..#####...",
  "..........",
  "#########.",
];

/** Where one drinks something while looking at the square. */
const CAFE: Shop = {
  tones: ["#8f3a34", "#c65a49", "#eda184"],
  sign: (sheet, middle) => {
    sheet.rect(middle - 13, 43, 26, 15, "#fff7e6", 2);
    sheet.drawing(middle - 5, 45, CUP, { "#": "#7a4634" }, { out: 3 });
  },
  goods: ["#e8c07a", "#a8633f", "#f29fb4", "#f7e3b0"],
};

/**
 * A house with its weathervane: the thinnest thing of its row must be the highest, since the top of a
 * row that has gone down stays drawn on the ground.
 */
const withVane =
  (look: Cottage): DrawFront =>
  (model, left, cells) => {
    cottage(model, left, cells, look);
    const x = left + cells * 12 + 14;
    const top = look.storeys === 2 ? 138 : 110;
    model.box([x, BACK, top - 28], [x, BACK, top], "#3b4252");
    for (let u = -7; u <= 7; u++) {
      const half = u > 3 ? 7 - u : u < -4 ? 2 : 0;
      model.box([x + u, BACK, top - 9 - half], [x + u, BACK, top - 9 + half], GOLD);
    }
  };

const FRONTS: Readonly<Record<"y-min" | "x-min" | "y-max" | "x-max", readonly Lot[]>> = {
  "y-min": [
    { kind: "shop", cells: 4, look: CAFE },
    { kind: "hedge", cells: 1 },
    { kind: "own", cells: 6, draw: townHall },
    { kind: "hedge", cells: 1 },
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: OCHRE_TILES,
        plaster: ROSE,
        beam: "#a07a5e",
        storeys: 2,
        door: 37,
        doorColor: "#4f83bb",
        windows: [13, 67],
        shutters: "#4f83bb",
      },
    },
  ],
  "x-min": [
    {
      kind: "own",
      cells: 5,
      draw: withVane({
        roof: RED_TILES,
        plaster: CREAM,
        beam: "#a07a5e",
        storeys: 2,
        door: 49,
        doorColor: "#5b9f6a",
        windows: [18, 84],
        shutters: "#5b9f6a",
        chimney: 20,
      }),
    },
    { kind: "gate", cells: 4 },
    { kind: "shop", cells: 5, look: CORNER_SHOP },
  ],
  "x-max": [
    {
      kind: "own",
      cells: 5,
      draw: withVane({
        roof: BLUE_TILES,
        plaster: PALE,
        beam: "#8d97a8",
        storeys: 2,
        door: 14,
        doorColor: "#a8363a",
        windows: [52, 86],
        chimney: 90,
      }),
    },
    { kind: "gate", cells: 4 },
    {
      kind: "inn",
      cells: 5,
      look: {
        roof: GREEN_TILES,
        plaster: CREAM,
        storeys: 2,
        door: 49,
        doorColor: "#7d5236",
        windows: [16, 86],
        isLit: true,
      },
    },
  ],
  "y-max": [
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: GREEN_TILES,
        plaster: PALE,
        door: 14,
        doorColor: "#d98d3f",
        windows: [58],
        shutters: "#d98d3f",
        dormer: 54,
      },
    },
    { kind: "hedge", cells: 1 },
    { kind: "care", cells: 6 },
    { kind: "hedge", cells: 1 },
    {
      kind: "own",
      cells: 4,
      draw: withVane({
        roof: BLUE_TILES,
        plaster: ROSE,
        beam: "#a07a5e",
        door: 56,
        doorColor: "#7d5236",
        windows: [20],
        shutters: "#a8363a",
        chimney: 20,
      }),
    },
  ],
};

/** A bed of flowers in a stone kerb, one colour to a corner; beds side by side make a long one. */
function flowerBed(): VoxelModel {
  const model = new VoxelModel();
  model.box([-12, -10, 0], [11, 9, 5], CUT_STONE[1]);
  model.box([-12, -10, 5], [11, 9, 5], CUT_STONE[2]);
  model.box([-12, -8, 5], [11, 7, 6], "#5f4130");
  for (let row = 0; row < 4; row++) {
    for (let stem = 0; stem < 6; stem++) {
      const x = -10 + stem * 4;
      const y = -6 + row * 4;
      const high = 9 + Math.floor(grain(stem, row, 5) * 3);
      model.box(
        [x - 1, y - 1, 6],
        [x + 1, y + 1, 8],
        grain(stem, row, 2) > 0.5 ? "#3f9a45" : "#2f7d4c",
      );
      model.box([x, y, 8], [x, y, high], "#58b35a");
      const tone = PETALS[(row + (stem >> 1)) % PETALS.length] ?? GOLD;
      model.box([x - 1, y - 1, high], [x + 1, y + 1, high + 1], tone);
      model.set(x, y, high + 2, tone);
    }
  }
  return model;
}

/** A small round table under its parasol, a stool on each side. */
function parasolTable(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 0.5], [5, 5, 1], "#59606e");
  model.box([-1, -1, 1], [0, 0, 38], "#fff7e6");
  blob(model, [0, 0, 11.5], [7.5, 7.5, 1.1], "#fff7e6", 3);
  model.box([3, -2, 13], [4, -1, 15], "#4f83bb");
  model.box([-5, 1, 13], [-4, 2, 15], "#c65a49");
  for (const [x, y] of [
    [-9, -8],
    [8, 8],
  ] as const) {
    model.box([x - 2, y - 2, 0], [x + 1, y + 1, 5], "#8a5636");
    model.box([x - 3, y - 3, 6], [x + 2, y + 2, 7], "#c98a52");
  }
  for (let x = -13; x < 13; x++) {
    for (let y = -13; y < 13; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far < 13) {
        const z = 38 - Math.round((far / 13) ** 1.5 * 9);
        const slice = Math.floor(((Math.atan2(y + 0.5, x + 0.5) + Math.PI) * 4) / Math.PI);
        model.box(
          [x, y, z - (far > 11.5 ? 3 : 1)],
          [x, y, z],
          slice % 2 === 0 ? "#c65a49" : "#fff7e6",
        );
      }
    }
  }
  blob(model, [0, 0, 39], [1.6, 1.6, 1.8], GOLD);
  return model;
}

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `${ID}-${id}`,
  name,
  family: "Ville",
  note: "",
  footprint: [1, 1],
  height,
  build,
});

const [ROSY, RED, BLUE, OCHRE] = [
  backHouse(ID, "rose", {
    roof: SLATE,
    plaster: ROSE,
    beam: "#a07a5e",
    storeys: 2,
    door: 14,
    doorColor: "#7d5236",
    windows: [58],
    chimney: 70,
  }),
  backHouse(ID, "rouge", {
    roof: RED_TILES,
    plaster: PALE,
    storeys: 2,
    door: 56,
    doorColor: "#4f83bb",
    windows: [18],
  }),
  backHouse(ID, "bleue", {
    roof: BLUE_TILES,
    plaster: CREAM,
    storeys: 2,
    door: 36,
    doorColor: "#a8363a",
    windows: [12, 66],
    chimney: 20,
  }),
  backHouse(ID, "ocre", {
    roof: OCHRE_TILES,
    plaster: CREAM,
    door: 14,
    doorColor: "#7d5236",
    windows: [58],
    chimney: 64,
  }),
];

const { houses, isBuilt } = backRow(
  [WIDTH, HEIGHT],
  [
    { edge: "y-min", at: 0, prop: BLUE },
    { edge: "y-min", at: 12, prop: RED },
    { edge: "y-max", at: 0, prop: OCHRE },
    { edge: "y-max", at: 6, prop: ROSY },
    { edge: "y-max", at: 12, prop: BLUE },
    { edge: "x-min", at: 0, prop: ROSY },
    { edge: "x-min", at: 10, prop: OCHRE },
    { edge: "x-max", at: 0, prop: RED },
    { edge: "x-max", at: 10, prop: ROSY },
  ],
);

/** The town goes on: the street leaves by both gates, lanes and a second row of houses behind. */
function town(x: number, y: number, distance: number): Ground {
  const isStreet = y >= 5 && y <= 8;
  if (distance <= 3.3 || isBuilt(x, y) || isStreet) {
    return { block: "paving", halves: 2 };
  }
  const tree = grain(x, y, 5) > 0.6 ? "arbre-large" : "arbre-rond";
  const pick = grain(x, y, 9);
  return {
    block: "grass",
    halves: 2,
    ...(pick > 0.68 ? {} : { object: { prop: kit(pick > 0.34 ? tree : "buisson") } }),
  };
}

const { walls, scenery } = streetSides(ID, [WIDTH, HEIGHT], FRONTS);

export const sheet: MapSheet = {
  id: ID,
  name: "Place de ville",
  region: "Lieux communs",
  isShipped: true,
  place: "La grand-place des villes qui n'ont pas la leur.",
  intent:
    "La place d'une petite ville un jour de beau temps : l'hôtel de ville et son horloge, une fontaine, la terrasse d'un café, un jardin fleuri. On tourne autour de la fontaine, on monte sur la terrasse pour dominer la place, ou on passe par le jardin entre les parterres.",
  cast: [
    ["pikachu", 4, 6, 0, "east"],
    ["eevee", 3, 4, 0, "east"],
    ["squirtle", 6, 8, 0, "east"],
    ["growlithe", 11, 7, 1, "west"],
    ["jigglypuff", 10, 4, 1, "west"],
    ["meowth", 9, 1, 1, "west"],
  ],
  draw: () => ({
    margin: 7,
    around: town,
    heights: mirrored([
      "22234444",
      "22234444",
      "22222233",
      "22222222",
      "22222333",
      "22223333",
      "22223333",
      "22223333",
      "22223333",
      "22222333",
      "22222222",
      "22222222",
      "22222222",
      "22222222",
    ]),
    // k: the street around. v: the terrace and the round of the fountain. g: the garden.
    grounds: mirrored([
      "kkkvvvvv",
      "kkkvvvvv",
      "kkkkkkvv",
      "kkkkkkkk",
      "kkkkkvvv",
      "kkkkvvvv",
      "kkkkvvvv",
      "kkkkvvvv",
      "kkkkvvvv",
      "kkkkkvvv",
      "kkkkkkkk",
      "kggggggk",
      "kggggggk",
      "kkkkkkkk",
    ]),
    // Written whole: the fountain and the stall start from their lower left cell.
    objects: [
      "....m......m....",
      "................",
      ".ff.f......f.ff.",
      "................",
      "....l......l....",
      "................",
      "................",
      ".......F........",
      "................",
      "....l......l....",
      "......b..b......",
      ".tffw......wfft.",
      ".w.w.t....t.w.w.",
      ".......e........",
    ],
    legend: {
      F: { prop: kit("fontaine") },
      m: { prop: own("table", "Table en terrasse", 1.5, parasolTable) },
      f: { prop: own("parterre", "Parterre", 0.5, flowerBed) },
      l: { prop: kit("lampadaire") },
      b: { prop: kit("banc"), turns: 2 },
      t: { prop: kit("arbre-fleurs") },
      w: { prop: kit("fleurs") },
      e: { prop: kit("etal"), turns: 2 },
    },
    scenery: [...scenery, ...houses],
    walls,
    spawns: { 2: [rectangle(0, 4, 2, 6), rectangle(14, 4, 2, 6)] },
  }),
};
