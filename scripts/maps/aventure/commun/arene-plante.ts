import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import {
  blob,
  foliage,
  grain,
  limb,
  type Prop,
  paintBark,
  type Ramp,
  shade,
  trunk,
} from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 66;
const IRON = "#f4f6ec";
const IRON_SHADE = "#c9d6c4";
const GREEN = "#3f8a57";
const GREEN_DARK = "#2b6145";
const LEAVES: Ramp = ["#2c7a45", "#4ba04c", "#93cc58"];
const CROWN: Ramp = ["#22693f", "#3f9445", "#86c551"];
const BARK: Ramp = ["#5a3a2a", "#7d5236", "#a06f45"];
const CLAY: Ramp = ["#96523c", "#c07350", "#dd9a70"];
const SOIL = "#5b4034";
const PINK = "#f08aa8";
const YELLOW = "#f8cf5c";
const SKY = ["#bfe6ee", "#e9fafb", "#a4d6dd"] as const;
/** Placeholders, painted over by `shade` and `paintBark`. */
const [LEAF, WOOD]: readonly [VoxelColor, VoxelColor] = ["#ff00ff", "#ff00fe"];
const CAP: readonly VoxelColor[] = [GREEN_DARK, GREEN, GREEN, "#7fc08a"];

/** The garden outside, seen through the panes: hedges, then the sky and a slant of light. */
function garden(a: number, b: number): VoxelColor {
  const near = 24 + Math.sin(a * 0.13) * 3 + Math.sin(a * 0.31 + 1) * 2;
  const far = 34 + Math.sin(a * 0.07 + 2) * 6 + Math.sin(a * 0.23) * 2;
  if (b < near) {
    return "#86bf95";
  }
  if (b < far) {
    return "#a6d4b0";
  }
  return (((a + WALL_HEIGHT - b) % 37) + 37) % 37 > 29 ? SKY[1] : SKY[0];
}

/** Low bricks, then glass up to the roof in white iron. */
function glasshouse(a: number, b: number): VoxelColor {
  const beat = ((a % 48) + 48) % 48;
  if (b < 15) {
    const course = b >> 2;
    const isJoint = b % 4 === 3 || (((a + course * 5) % 10) + 10) % 10 === 9;
    return b > 12 ? IRON : isJoint ? CLAY[0] : CLAY[1];
  }
  if (beat < 4) {
    return beat === 3 ? IRON_SHADE : IRON;
  }
  // The uprights of each bay meet in a pointed arch.
  const arch = 58 - ((beat - 25.5) / 22) ** 2 * 13;
  const isIron = beat % 11 === 3 || b === 32 || Math.abs(b - arch) < 1.2 || b > 60;
  return isIron ? IRON : garden(a, b);
}

const STAND: StandLook = {
  parapet: (a, b) => {
    const beat = ((a % 24) + 24) % 24;
    return b > 10
      ? "#a9744c"
      : b < 2
        ? SOIL
        : beat < 2
          ? "#6d4631"
          : b === 6
            ? "#7a5038"
            : "#8d5d40";
  },
  step: [IRON_SHADE, "#e4eadb"],
  seat: [GREEN, GREEN_DARK],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: glasshouse },
};

/** A plant that hangs from the roof: a thin stem and its leaves, one side then the other. */
function vine(sheet: WallSheet, u: number, long: number, seed: number): void {
  sheet.rect(
    u - 5,
    WALL_HEIGHT - 4 - long,
    11,
    long,
    (a, b) => {
      const stem = 5 + Math.round(Math.sin((b + seed * 7) * 0.22) * 1.6);
      const pair = (b + seed) >> 2;
      const side = pair % 2 === 0 ? 1 : -1;
      const away = (a - stem) * side;
      const isLeaf = away > 0 && away < 4 && (b + seed) % 4 < (away === 3 ? 2 : 3);
      if (isLeaf) {
        return grain(pair, seed, 4) > 0.9 ? PINK : LEAVES[away === 1 ? 0 : b % 2 === 0 ? 1 : 2];
      }
      return a === stem ? LEAVES[0] : null;
    },
    2,
  );
}

/** A box of leaves and flowers on the edge of something, `y` in front of the wall. */
function greenery(
  model: VoxelModel,
  [from, to]: readonly [number, number],
  [y, z]: readonly [number, number],
  seed: number,
): void {
  for (let x = from; x < to; x += 7) {
    const size = 3 + grain(x, seed, 1) * 1.6;
    blob(
      model,
      [x + 3, y, z + 1],
      [size + 0.8, 2.6, size],
      LEAVES[grain(x, seed, 2) > 0.5 ? 1 : 0],
    );
    blob(model, [x + 2, y - 0.5, z + 2.4], [size * 0.6, 2, size * 0.6], LEAVES[2]);
    if (grain(x, seed, 3) > 0.55) {
      blob(model, [x + 5, y - 2, z + 2], [1.4, 1.2, 1.4], grain(x, seed, 4) > 0.5 ? PINK : YELLOW);
    }
  }
}

function standWall(seed: number): VoxelModel {
  const model = stand(HEIGHT, STAND, seed);
  const half = HEIGHT * 12;
  greenery(model, [-half + 2, half - 6], [2, 14], seed);
  const sheet = new WallSheet(model, 40);
  for (let slot = 0; slot < 9; slot++) {
    vine(sheet, -half + 20 + slot * 43, 9 + Math.round(grain(slot, seed, 6) * 12), slot + seed);
  }
  return model;
}

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: glasshouse });

/** A leaf and its veins on a pale disc. */
function leafSign(sheet: WallSheet, u: number, z: number, radius: number, out: number): void {
  sheet.rect(
    u - radius,
    z - radius,
    radius * 2,
    radius * 2,
    (a, b) => {
      const [x, y] = [a - radius + 0.5, b - radius + 0.5];
      const far = Math.hypot(x, y);
      if (far > radius) {
        return null;
      }
      const [along, aside] = [(x + y) * Math.SQRT1_2, (x - y) * Math.SQRT1_2];
      const share = along / (radius * 0.78);
      const isLeaf = Math.abs(share) < 1 && Math.abs(aside) < radius * 0.48 * (1 - share ** 2);
      const isStem = Math.abs(aside) < 0.8 && along < radius * 0.5 && along > -radius * 0.92;
      return far > radius - 1.5 ? GREEN_DARK : isStem ? "#d8f0a8" : isLeaf ? "#5cab4e" : IRON;
    },
    out,
  );
}

/** A tree trained flat against the glass, its boughs in tiers. */
function espalier(model: VoxelModel, u: number, fruit: VoxelColor): void {
  limb(model, [u, -2, 0], [u, -2, 46], 1.8, 1.2, BARK[1]);
  for (const [tier, reach] of [17, 15, 11].entries()) {
    const z = 20 + tier * 12;
    limb(model, [u - reach, -2, z], [u + reach, -2, z], 1, 1, BARK[1]);
    for (let slot = -3; slot <= 3; slot++) {
      const x = u + (slot * reach) / 3;
      const lift = grain(slot, tier, u) * 2;
      blob(model, [x, -3, z + 2 + lift], [3.6, 2.4, 3.4], LEAVES[(slot + tier) % 2 === 0 ? 1 : 0]);
      blob(model, [x - 1, -4, z + 4 + lift], [2, 1.8, 1.8], LEAVES[2]);
      if ((slot + tier + 4) % 3 === 0) {
        blob(model, [x + 2, -6, z], [1.7, 1.7, 1.8], fruit);
      }
    }
  }
  model.box([u - 8, -7, 0], [u + 7, -1, 7], CLAY[1]);
  model.box([u - 9, -8, 6], [u + 8, -1, 8], CLAY[2]);
}

/** The way in: glass doors under a leaf, a tree trained on each side. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-32, 0, 64, 51, GREEN_DARK, 3);
  sheet.rect(
    -27,
    0,
    54,
    46,
    (a, b) => {
      const isRail = a < 2 || a > 51 || Math.abs(a - 26.5) < 2 || b > 43 || b === 18;
      return isRail ? IRON : ((a % 27) + 45 - b) % 23 > 16 ? SKY[1] : b < 18 ? "#a6d4b0" : SKY[0];
    },
    3,
  );
  leafSign(sheet, 0, 50, 10, 7);
  for (const side of [-1, 1]) {
    espalier(model, side * 66, "#f0793f");
    espalier(model, side * 118, "#e2504a");
  }
  for (const [u, long, seed] of [
    [-156, 24, 3],
    [-92, 12, 5],
    [-42, 9, 8],
    [44, 11, 2],
    [92, 14, 4],
    [152, 26, 7],
  ] as const) {
    vine(sheet, u, long, seed);
  }
  return model;
}

/** Behind the champion: the great fan of glass of the palm house, climbers up its ribs. */
function fanWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-64, 0, 128, 13, (_, b) => (b > 10 ? IRON : b % 4 === 3 ? CLAY[0] : CLAY[2]), 5);
  sheet.rect(
    -62,
    12,
    124,
    50,
    (a, b) => {
      const [x, y] = [(a - 61.5) / 62, b / 49];
      const far = Math.hypot(x, y);
      if (far > 1) {
        return null;
      }
      const ray = ((Math.atan2(b + 0.01, a - 61.5) * 12) / Math.PI + 0.5) % 1;
      const isRib = Math.abs(ray - 0.5) < 0.035 / Math.max(far, 0.25) && far > 0.3;
      const isRing = far > 0.95 || Math.abs(far - 0.64) < 0.02 || Math.abs(far - 0.31) < 0.025;
      if (isRib || isRing || b < 2) {
        return IRON;
      }
      return far < 0.31
        ? YELLOW
        : far < 0.64
          ? "#8fd0a0"
          : a - b > 40 && a - b < 52
            ? SKY[1]
            : SKY[0];
    },
    4,
  );
  greenery(model, [-62, 60], [-5, 12], 31);
  for (const u of [-96, 74]) {
    sheet.rect(
      u,
      15,
      22,
      42,
      (a, b) => (b < 8 && Math.abs(a - 10.5) > b * 1.4 ? null : a < 2 || a > 19 ? YELLOW : GREEN),
      2,
    );
    sheet.rect(u - 1, 55, 24, 3, "#a9744c", 4);
    leafSign(sheet, u + 11, 38, 8, 3);
  }
  for (const side of [-1, 1]) {
    espalier(model, side * 130, PINK);
  }
  for (const [u, long, seed] of [
    [-157, 22, 6],
    [-104, 13, 2],
    [-66, 20, 9],
    [-40, 7, 4],
    [42, 8, 3],
    [66, 22, 5],
    [104, 12, 8],
    [156, 25, 1],
  ] as const) {
    vine(sheet, u, long, seed);
  }
  return model;
}

/** The old tree the glasshouse was built around. */
function oldTree(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 34, 6, WOOD, { seed: 5, roots: 7 });
  for (const [x, y, z] of [
    [-13, 5, 40],
    [13, 6, 42],
    [2, -13, 39],
  ] as const) {
    limb(model, [0, 0, 26], [x, y, z], 3.4, 2, WOOD);
  }
  foliage(model, [0, 1, 50], [22, 21, 12], LEAF, { seed: 3, tufts: 22, tuft: 7.5 });
  foliage(model, [1, 0, 60], [14, 14, 9], LEAF, { seed: 8, tufts: 14, tuft: 6.5 });
  shade(model, LEAF, CROWN, { seed: 3, rough: 0.15 });
  paintBark(model, WOOD, BARK, 5);
  return model;
}

/** A great clay pot, broad leaves arching out of it. */
function palmPot(): VoxelModel {
  const model = new VoxelModel();
  pot(model, 12, 8);
  for (let leaf = 0; leaf < 9; leaf++) {
    const angle = leaf * 2.39996;
    const reach = 8 + grain(leaf, 1, 2) * 4;
    const top = 30 - leaf * 1.3;
    for (let step = 0; step <= 30; step++) {
      const along = step / 30;
      const far = along * reach;
      const z = 12 + Math.sin(along * 2.1) * (top - 12);
      const half = Math.sin(Math.min(1, along * 1.15) * Math.PI) * 2.6 + 0.4;
      for (let side = -half; side <= half; side += 0.5) {
        const tone = Math.abs(side) < 0.4 ? LEAVES[2] : along > 0.75 ? LEAVES[2] : LEAVES[1];
        model.set(
          Math.round(Math.cos(angle) * far - Math.sin(angle) * side),
          Math.round(Math.sin(angle) * far + Math.cos(angle) * side),
          Math.round(z),
          along < 0.3 ? LEAVES[0] : tone,
        );
      }
    }
  }
  return model;
}

function pot(model: VoxelModel, height: number, radius: number): void {
  for (let z = 0; z < height; z++) {
    const isLip = z > height - 4;
    const reach = isLip ? radius + 1.4 : radius - 2.4 + (z / height) * 2.6;
    blob(model, [0, 0, z + 0.5], [reach, reach, 0.6], isLip ? CLAY[2] : CLAY[1]);
  }
  blob(model, [0, 0, height], [radius - 0.4, radius - 0.4, 0.7], SOIL);
}

/** A wooden box of flowers, as wide as its cell: one leans on it. */
function flowerBox(): VoxelModel {
  const model = new VoxelModel();
  model.box([-11, -7, 0], [10, 6, 8], "#8d5d40");
  for (const x of [-11, 9]) {
    model.box([x, -8, 0], [x + 1, 7, 9], "#6d4631");
  }
  model.box([-11, -8, 8], [10, -7, 9], "#a9744c");
  model.box([-11, 6, 8], [10, 7, 9], "#a9744c");
  for (let stem = 0; stem < 15; stem++) {
    const [x, y] = [-8 + (stem % 5) * 4, -4 + Math.floor(stem / 5) * 4];
    const z = 10 + grain(stem, 2, 5) * 3;
    blob(model, [x, y, z], [2.8, 2.6, 2.6], LEAVES[stem % 2]);
    if (stem % 3 !== 1) {
      const tone = [PINK, YELLOW, "#fdf6ea"][stem % 7 < 3 ? 0 : stem % 7 < 5 ? 1 : 2] ?? PINK;
      blob(model, [x, y - 0.5, z + 3], [2, 2, 1.5], tone);
    }
  }
  return model;
}

/** A wheelbarrow of fresh earth, a seedling in it: the gardener is not far. */
function wheelbarrow(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 6; z < 15; z++) {
    const flare = Math.floor((z - 6) / 3);
    const [x0, x1, y0, y1] = [-6 - flare, 5 + flare, -5 - flare, 4 + flare];
    model.box([x0, y0, z], [x1, y1, z], z === 14 ? "#7fb0c4" : "#4f86a0");
  }
  blob(model, [0, 0, 14.5], [6.5, 5.5, 3.4], SOIL);
  blob(model, [-2, 0, 20], [2.6, 2.6, 3], LEAVES[1]);
  blob(model, [1, -1, 22], [2.2, 2.2, 2], LEAVES[2]);
  blob(model, [0, -1, 24], [1.6, 1.6, 1.4], PINK);
  // The wheel in front, the handles and the two feet behind.
  for (let x = -12; x < -3; x++) {
    for (let z = 0; z < 9; z++) {
      const far = Math.hypot(x + 7.5, z - 4);
      if (far < 4.6) {
        model.box([x, -1, z], [x, 0, z], far > 2.8 ? "#3b3f47" : "#c9ccc8");
      }
    }
  }
  for (const y of [-5, 4]) {
    model.box([3, y, 0], [4, y, 6], BARK[0]);
    limb(model, [-4, y, 7], [11, y, 12], 0.9, 0.9, BARK[2]);
  }
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `arene-plante-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
});

export const sheet: MapSheet = {
  id: "arene-plante",
  isShipped: true,
  name: "Arène Plante",
  region: "Lieux communs",
  place: "Les Arènes de type Plante de toutes les régions.",
  intent:
    "Une serre bâtie autour d'un vieil arbre. Les allées pavées sont droites et rapides, mais à découvert ; les massifs surélevés prennent un pas de plus et leurs hautes herbes cachent celui qui s'y glisse. L'arbre oblige à choisir un côté.",
  cast: [
    ["pikachu", 7, 5, 0, "south"],
    ["charmander", 4, 6, 0, "south"],
    ["squirtle", 9, 4, 0, "south"],
    ["venusaur", 6, 10, 1, "north"],
    ["tangela", 4, 11, 1, "north"],
    ["vileplume", 9, 9, 1, "west"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "grass", halves: 2 }),
    // v: the alleys. g: the beds.
    grounds: halfTurn([
      "vvvvvvvvvvvvvv",
      "vvvvvvvvvvvvvv",
      "vvvvvvvvvvvvvv",
      "gggggvvvggggvv",
      "gggggvvvggggvv",
      "gggggvvvggggvv",
      "vvvvvvggvvvvvv",
      "vvvvvggggvvvvv",
    ]),
    heights: halfTurn([
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "44333222333322",
      "44433222344322",
      "43333222333322",
      "22222233222222",
      "22222333322222",
    ]),
    objects: [
      "..............",
      "p............p",
      "..............",
      "f.hh....hf.h..",
      ".hf.h.b.h.hh.o",
      "h..hh....hf...",
      ".........b....",
      "..b...........",
      "......a....b..",
      "....b.........",
      "...fh....hh..h",
      "o.hh.h.b.h.fh.",
      "..h.fh....hh.f",
      "..............",
      "p............p",
      "..............",
    ],
    legend: {
      h: { prop: kit("herbes"), isTallGrass: true },
      f: { prop: kit("fleurs") },
      b: { prop: own("bac", "Bac de fleurs", 0.5, flowerBox) },
      p: { prop: own("pot", "Grand pot", 1, palmPot) },
      o: { prop: own("brouette", "Brouette", 0.5, wheelbarrow) },
      a: { prop: own("arbre", "Vieil arbre", 3, oldTree, [2, 2]) },
    },
    walls: roomWalls("arene-plante", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => standWall(7)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => standWall(18)],
      "y-max": ["verriere", "Grande verrière", fanWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
