import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { type Ground, isScattered, kit, type MapSheet, rectangle } from "../../map-kit.js";
import {
  CORNER_SHOP,
  cottage,
  type DrawFront,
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

/** The charcoal burner: a stone kiln, its red mouth and its chimney, a lean-to full of logs. */
const kiln: DrawFront = (model, left, cells) => {
  const right = left + cells * 24 - 1;
  const middle = left + 38;
  for (let x = -34; x <= 34; x++) {
    const top = Math.round(62 * Math.sqrt(1 - (x / 37) ** 2));
    for (let z = 0; z <= top; z++) {
      const course = z >> 3;
      const isJoint = z % 8 === 0 || (x + 40 + (course % 2) * 6) % 12 === 0;
      const stone = grain((x + 40 + (course % 2) * 6) / 12, course, 4);
      const tone = isJoint ? "#6d6660" : stone > 0.66 ? "#b3a89b" : "#978c80";
      model.box([middle + x, FRONT - 2, z], [middle + x, 11, z], tone);
    }
  }
  model.box([middle - 9, 0, 50], [middle + 8, 11, 96], "#857a70");
  model.box([middle - 11, -2, 92], [middle + 10, 11, 97], "#b3a89b");
  const sheet = new WallSheet(model, FRONT - 2);
  sheet.rect(
    middle - 15,
    0,
    30,
    31,
    (a, b) => (Math.hypot(a - 14.5, Math.max(0, b - 15)) > 15 ? null : "#c9bfb2"),
    2,
  );
  sheet.rect(
    middle - 11,
    3,
    22,
    24,
    (a, b) => {
      const far = Math.hypot(a - 10.5, Math.max(0, b - 12));
      const flame = 7 + grain(a >> 1, 2, 6) * 9;
      return far > 11 ? null : b < flame * 0.6 ? "#ffe08a" : b < flame ? "#f58b3c" : "#43292a";
    },
    2,
  );
  // The lean-to.
  const from = middle + 38;
  model.box([from, 6, 0], [right - 3, 11, 44], "#7d5236");
  for (let row = 0; row < 5; row++) {
    for (let x = from + 6 + (row % 2) * 4; x < right - 8; x += 8) {
      blob(model, [x, 0, 4 + row * 7], [4, 5, 4], "#6b4a35");
      model.box([x - 2, -5, 2 + row * 7], [x + 1, -5, 5 + row * 7], LOG_END);
    }
  }
  for (const x of [from, right - 5]) {
    model.box([x, FRONT, 0], [x + 2, FRONT + 2, 46], "#8a5636");
  }
  for (let y = FRONT - 5; y <= 11; y++) {
    const z = 45 + Math.round((y - FRONT + 5) * 0.7);
    for (let x = from - 3; x <= right - 1; x++) {
      model.box(
        [x, y, z],
        [x, y, z + 2],
        (x - from + 60) % 8 === 0 ? BARK_TILES[0] : BARK_TILES[1],
      );
    }
  }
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

/** Foundations under the fronts, then gardens, then the edge of the forest. */
function around(x: number, y: number, distance: number): Ground {
  if (distance <= 1.5) {
    return { block: "packed-dirt", halves: 2 };
  }
  const object =
    distance > 2.4 && isScattered(x, y, 1, 11)
      ? { prop: kit(grain(x, y, 5) > 0.55 ? "arbre-large" : "arbre-rond") }
      : isScattered(x, y, 1, 4)
        ? { prop: kit("buisson") }
        : undefined;
  return { block: "grass", halves: 2, object };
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
    margin: 5,
    around,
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
      // A model lies along the rows of the map: a quarter turn lays it along its footprint.
      e: { prop: kit("etal"), turns: 1 },
      w: { prop: own("bois", "Tas de bois", 1, logPile), turns: 1 },
      c: { prop: own("charrette", "Charrette de charbon", 1, cart), turns: 1 },
      l: { prop: kit("lampadaire") },
      u: { prop: kit("puits") },
    },
    scenery,
    walls,
    spawns: { 2: [rectangle(0, 4, 3, 4), rectangle(17, 4, 3, 4)] },
  }),
};
