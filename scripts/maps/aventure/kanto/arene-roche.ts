import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, boulder, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, type WallLook } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const STONE: Ramp = ["#6f625c", "#948479", "#b8a797"];
/** The rocks of the floor, warmer than the walls. */
const BROWN_STONE: Ramp = ["#75543f", "#a27a5a", "#c9a27c"];
const STRATA: readonly VoxelColor[] = ["#7a6e68", "#857972", "#91847b", "#9d9086", "#aa9d91"];
const BONE: Ramp = ["#c9b48f", "#e8d9b5", "#f6ecd2"];
const EARTH = "#6b5348";
const RUST = "#c4703f";
const DAYLIGHT = ["#cdeaf3", "#eef9ff", "#a9d3e0"] as const;

/** Rough blocks of any width, darker towards the floor; a coping of dressed stone. */
const ROCK: WallLook = {
  height: 72,
  cap: ["#8a7468", "#c2ae9a", "#d6c4ae", "#e4d5c0"],
  paint: (a, b) => {
    const lean = Math.round(Math.sin(a * 0.05) * 2 + Math.sin(a * 0.17));
    const course = Math.floor((b + lean + 8) / 14);
    const shift = a + 400 + course * 17 + Math.round(Math.sin(b * 0.6));
    const block = Math.floor(shift / 22);
    const [left, low] = [shift % 22, (b + lean + 8) % 14];
    if (left < 1 || low < 1) {
      return "#5f5550";
    }
    const isLit = low > 11 || left > 19;
    const tone = grain(block, course, 4) * 3 + (isLit ? 1 : 0) + b / 60;
    return STRATA[Math.min(STRATA.length - 1, Math.floor(tone))] ?? "#93867c";
  },
};

type Paint = (across: number, up: number) => VoxelColor | null;

/** A slab of paler stone, framed, with a fossil standing out of it. */
function slab(
  sheet: WallSheet,
  u: number,
  [width, height]: readonly [number, number],
  fossil: Paint,
): void {
  sheet.rect(u - 2, 14, width + 4, height + 4, EARTH, 2);
  sheet.rect(
    u,
    16,
    width,
    height,
    (a, b) => (grain(a >> 2, b >> 1, 6) > 0.8 ? "#c7a883" : "#d3b78f"),
    3,
  );
  sheet.rect(u, 16, width, height, fossil, 5);
  sheet.rect(u + width / 2 - 9, 8, 18, 4, "#e0a63c", 2);
}

/** A coiled shell. */
const spiral: Paint = (a, b) => {
  const [x, y] = [a - 21.5, b - 19.5];
  const far = Math.hypot(x, y);
  const angle = (Math.atan2(y, x) + Math.PI) / (2 * Math.PI);
  const ring = (far / 5.4 - angle + 8) % 1;
  if (far > 14 + angle * 4.5) {
    return null;
  }
  const isRib = Math.floor(angle * 40) % 2 === 0;
  return ring < 0.24 ? EARTH : isRib ? BONE[1] : BONE[2];
};

/** A flat shell with a round shield, two eyes and a ribbed tail. */
const trilobite: Paint = (a, b) => {
  const [x, y] = [Math.abs(a - 21.5), b - 19];
  const isHead = y > 2 && Math.hypot(x, (y - 2) * 1.15) < 16;
  const half = 13 + y * 0.45;
  const isBody = y <= 2 && y > -17 && x < half;
  if (!isHead && !isBody) {
    return null;
  }
  if (isHead) {
    return Math.hypot(x - 7, y - 8) < 2.4 ? EARTH : x < 4 ? BONE[2] : BONE[1];
  }
  return (y + 40) % 4 < 1 ? EARTH : x < 4 ? BONE[2] : BONE[1];
};

/** The skeleton of a great winged beast, three cells wide. */
const winged: Paint = (a, b) => {
  const [x, y] = [a - 48, b - 20];
  const near = (x0: number, y0: number, x1: number, y1: number, thick: number): boolean => {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const share = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - x0 - dx * share, y - y0 - dy * share) < thick;
  };
  if (Math.hypot(x - 18, (y - 13) * 1.3) < 6) {
    return Math.hypot(x - 19, y - 14) < 1.8 ? EARTH : BONE[2];
  }
  const isBone =
    near(22, 12, 37, 8, 1.8) ||
    near(12, 11, 0, 2, 1.8) ||
    near(0, 2, -34, -11, 1.5) ||
    near(2, 4, -12, 17, 1.6) ||
    near(-12, 17, -42, 12, 1.4) ||
    near(-12, 17, -30, 0, 1.1) ||
    near(-4, 0, 4, -14, 1.5) ||
    near(-10, -3, -8, -15, 1.5) ||
    (x > -14 && x < 8 && y < 6 && y > -9 && x % 4 === 0 && y < 5 - Math.abs(x + 3) * 0.3);
  return isBone ? BONE[1] : null;
};

/** A brazier on its bracket. */
function torch(model: VoxelModel, sheet: WallSheet, u: number): void {
  sheet.rect(u - 3, 34, 6, 5, "#3b3a42", 7);
  for (const [z, size, tone] of [
    [42, 4, "#f07a3c"],
    [44, 3, "#f9b04a"],
    [47, 1.8, "#ffe9a0"],
  ] as const) {
    blob(model, [u, -4, z], [size, size * 0.8, size * 1.3], tone);
  }
}

function sideWall(first: Paint, last: Paint): VoxelModel {
  const model = plainWall(HEIGHT, 7, ROCK);
  const sheet = new WallSheet(model, 0);
  slab(sheet, -160, [44, 40], first);
  slab(sheet, -48, [96, 40], winged);
  slab(sheet, 116, [44, 40], last);
  for (const u of [-82, 82]) {
    torch(model, sheet, u);
  }
  return model;
}

/** The way in: a double door of iron under a lintel cut from one block. */
function doorWall(): VoxelModel {
  const model = plainWall(WIDTH, 7, ROCK);
  const sheet = new WallSheet(model, 0);
  sheet.rect(-38, 0, 76, 62, (a, b) => STONE[(b >> 3) % 2 === 0 ? 2 : a % 19 < 2 ? 0 : 1], 5);
  sheet.rect(
    -25,
    0,
    50,
    44,
    (a, b) => {
      const isRail = a < 2 || a > 47 || Math.abs(a - 24.5) < 2 || b > 41;
      return isRail ? "#5a4a44" : ((a % 25) + 45 - b) % 23 > 16 ? DAYLIGHT[1] : DAYLIGHT[0];
    },
    5,
  );
  sheet.rect(-42, 46, 84, 7, STONE[2], 8);
  badge(sheet, 0, 57);
  for (const u of [-128, 84]) {
    sheet.window(u, 22, 40, 32, "#8a5a44", DAYLIGHT);
  }
  torch(model, sheet, -62);
  torch(model, sheet, 62);
  return model;
}

/** An eight-sided grey stone. */
function badge(sheet: WallSheet, u: number, z: number): void {
  sheet.rect(
    u - 9,
    z - 9,
    18,
    18,
    (a, b) => {
      const [x, y] = [Math.abs(a - 8.5), Math.abs(b - 8.5)];
      const far = Math.max(x, y, (x + y) * 0.72);
      return far > 8.6 ? null : far > 6.6 ? "#59555c" : b > a ? "#c9c4c4" : "#a39da0";
    },
    9,
  );
}

/** Behind the champion: a cave mouth between two banners. */
function championWall(): VoxelModel {
  const model = plainWall(WIDTH, 7, ROCK);
  const sheet = new WallSheet(model, 0);
  sheet.rect(
    -50,
    0,
    100,
    60,
    (a, b) => {
      const far = Math.hypot((a - 49.5) / 50, b / 58) + (grain(a >> 3, b >> 3, 2) - 0.5) * 0.09;
      return far > 1 ? null : far > 0.84 ? STONE[2] : far > 0.72 ? STONE[0] : "#3c3035";
    },
    4,
  );
  for (const [x, wide, high] of [
    [-20, 11, 26],
    [4, 14, 34],
    [24, 9, 20],
  ] as const) {
    limb(model, [x, -3, 0], [x, -3, high], wide / 2, 1.5, STONE[1]);
  }
  for (const u of [-88, 66]) {
    sheet.rect(u, 14, 22, 44, (a, b) => (b < 8 && Math.abs(a - 10.5) > b * 1.4 ? null : RUST), 2);
    sheet.rect(u, 56, 22, 3, BONE[2], 4);
    badge(sheet, u + 11, 40);
  }
  torch(model, sheet, -116);
  torch(model, sheet, 116);
  return model;
}

type Block = readonly [x: number, y: number, half: number, high: number, seed: number];

const TALL_ROCKS: readonly Block[] = [
  [-2, 2, 8, 24, 4],
  [6, -3, 5.5, 14, 11],
  [-6, -6, 5, 8, 7],
];
const LOW_ROCKS: readonly Block[] = [
  [-3, 1, 7.5, 12, 9],
  [6, 3, 5, 7, 3],
  [3, -7, 4, 5, 14],
];

/** Blocks leaning on one another, a little gravel at their feet. */
const rocks = (blocks: readonly Block[]) => (): VoxelModel => {
  const model = new VoxelModel();
  for (const [x, y, half, high, seed] of blocks) {
    boulder(model, [x, y], [half, half * 0.85, high], BROWN_STONE, { seed, sides: 6, slope: 0.3 });
  }
  for (let pebble = 0; pebble < 7; pebble++) {
    const angle = pebble * 0.9 + grain(pebble, 1, 3) * 0.6;
    const [x, y] = [Math.cos(angle) * 9.5, Math.sin(angle) * 9];
    blob(model, [x, y, 0.5], [1.8, 1.5, 1.4], BROWN_STONE[pebble % 3 === 0 ? 2 : 1]);
  }
  return model;
};

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `arene-roche-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
});

export const sheet: MapSheet = {
  id: "arene-roche",
  isShipped: true,
  name: "Arène Roche",
  region: "Kanto",
  place: "L'Arène d'Argenta, à deux pas du musée et de ses fossiles.",
  intent:
    "Un creux de terre battue entre deux gradins de roche. Le chemin direct se fait sous les tirs d'en haut ; grimper prend du temps, mais celui qui tient une corniche tient l'arène.",
  cast: [
    ["pikachu", 6, 3, 0, "south"],
    ["squirtle", 4, 4, 0, "south"],
    ["bulbasaur", 1, 5, 0, "south"],
    ["onix", 7, 8, 1, "north"],
    ["geodude", 8, 12, 1, "north"],
    ["kabutops", 12, 9, 1, "west"],
  ],
  draw: () => ({
    // O: the ledges and the ridge. P: the hollow.
    grounds: halfTurn([
      "PPPPPPPPPPPPPP",
      "PPPPPPPPPPPPPP",
      "OOPPPPPPPPPPOO",
      "OOOPPPPPPPPOOO",
      "OOOPPPPPPPPPOO",
      "OOOOPPPPPPPOOO",
      "OOOPPPOOPPPOOO",
      "OOPPPOOOOPPPOO",
    ]),
    heights: halfTurn([
      "22222222222222",
      "22222222222222",
      "33222222222233",
      "44322222222344",
      "55422222222244",
      "55432222222344",
      "44322233222344",
      "33222344322233",
    ]),
    objects: halfTurn([
      "..............",
      "b............b",
      ".....s........",
      ".........b....",
      "...b..........",
      "..........s...",
      "....s.........",
      "..............",
    ]),
    legend: {
      b: { prop: own("rocher", "Rocher", 1, rocks(TALL_ROCKS)) },
      s: { prop: own("pierre", "Pierre basse", 0.5, rocks(LOW_ROCKS)) },
    },
    walls: roomWalls("arene-roche", 4, {
      "x-min": ["fossiles-ouest", "Mur aux fossiles, ouest", () => sideWall(spiral, trilobite)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["fossiles-est", "Mur aux fossiles, est", () => sideWall(trilobite, spiral)],
      "y-max": ["grotte", "Bouche de la grotte", championWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
