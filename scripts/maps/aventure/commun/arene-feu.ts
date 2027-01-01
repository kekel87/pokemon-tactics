import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 70;
const BRICK: Ramp = ["#7c3c37", "#94493d", "#ab5a45"];
const SOOT: Ramp = ["#352e38", "#4a414b", "#665a61"];
const IRON: Ramp = ["#3b3c48", "#5b5d6b", "#8b8e9a"];
const COPPER: Ramp = ["#8a4a2c", "#c27540", "#eaa868"];
const SAND = "#d9b48a";
const INK = "#2a232c";
/** From the heart of a fire to its tips. */
const FIRE = ["#fff0a8", "#ffc63c", "#ff8f2c", "#e8502c"] as const;
const CAP: readonly VoxelColor[] = [IRON[0], COPPER[1], COPPER[1], COPPER[2]];
/** The firebricks of the floor: ashen, so that the red and the blue of the game both read. */
const TILE = ["#c0b1aa", "#b1a29c"] as const;
const JOINT = "#877772";

/** A flame seen flat, `a` counted from its middle, or nothing outside of it. */
function flame(a: number, b: number, wide: number, high: number): VoxelColor | null {
  const up = b / high;
  if (up < 0 || up >= 1) {
    return null;
  }
  const x = a - Math.sin(up * 5) * wide * 0.1;
  const half = (wide / 2) * (up < 0.3 ? 0.62 + up * 1.27 : ((1 - up) / 0.7) ** 0.85);
  const share = Math.abs(x) / Math.max(half, 0.5) + up * 0.55;
  if (Math.abs(x) > half) {
    return null;
  }
  return share < 0.45 ? FIRE[0] : share < 0.75 ? FIRE[1] : share < 1.05 ? FIRE[2] : FIRE[3];
}

/** Bricks in courses, a few of them burnt or pale. */
function bricks(a: number, b: number): VoxelColor {
  const course = Math.floor(b / 7);
  const brick = Math.floor((a + (course % 2) * 8 + 800) / 16);
  const pick = grain(brick, course, 4);
  return pick < 0.16 ? BRICK[0] : pick > 0.86 ? BRICK[2] : BRICK[1];
}

/** Brick between iron posts, blackened at the foot, a copper pipe running under the roof. */
function forge(a: number, b: number): VoxelColor {
  const beat = ((a % 56) + 56) % 56;
  if (b > 53 && b < 60) {
    const isRing = beat % 28 === 14 || beat % 28 === 15;
    return isRing ? IRON[0] : b === 58 ? COPPER[2] : b < 55 ? COPPER[0] : COPPER[1];
  }
  if (beat < 7) {
    const isRivet = beat === 3 && b % 9 === 4;
    return isRivet ? IRON[2] : beat === 0 || beat === 6 ? IRON[0] : IRON[1];
  }
  if (b < 14) {
    return b > 11 ? SOOT[2] : b < 2 ? INK : SOOT[1];
  }
  return bricks(a, b);
}

const STAND: StandLook = {
  // A row of flames along the parapet.
  parapet: (a, b) => {
    const beat = ((a % 16) + 16) % 16;
    const tall = Math.floor(a / 16) % 2 === 0 ? 10 : 7;
    return b > 12 ? COPPER[1] : b < 2 ? INK : (flame(beat - 7.5, b - 2, 11, tall) ?? SOOT[0]);
  },
  step: [SOOT[1], SOOT[2]],
  seat: ["#d9713a", "#a84a30"],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: forge },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: forge });

const isInArch = (a: number, b: number, half: number, top: number): boolean =>
  b < top - half ? Math.abs(a) < half : Math.hypot(a, b - (top - half)) < half;

/** A volcano at dusk, a thread of lava down its side and smoke over it. */
function volcano(a: number, b: number): VoxelColor {
  const slope = Math.abs(a) < 4 ? 25 : 25 - (Math.abs(a) - 4) * 1.15;
  if (b < slope) {
    const thread = Math.sin(b * 0.45) * 1.6 + 1;
    return Math.abs(a - thread) < 1.3 && b > 5 ? FIRE[2] : a < -1 ? "#6a3f4c" : "#4f3140";
  }
  const isSmoke =
    Math.hypot(a - 3, b - 31) < 4.5 || Math.hypot(a - 9, b - 35) < 5 || Math.hypot(a, b - 27) < 3;
  return isSmoke ? "#8c5f66" : b < 14 ? "#ffc27a" : b < 25 ? "#f4945c" : "#cf6752";
}

/** A tall window on the volcano, in an iron frame. */
function bay(sheet: WallSheet, u: number): void {
  const [half, top] = [18, 36];
  sheet.rect(u - 21, 15, 42, 39, (a, b) => (isInArch(a - 20.5, b, 21, 39) ? IRON[0] : null), 2);
  sheet.rect(
    u - half,
    17,
    half * 2,
    top,
    (a, b) => {
      const x = a - half + 0.5;
      if (!isInArch(x, b, half, top - 1)) {
        return null;
      }
      return Math.abs(Math.abs(x) - 7) < 1 || b === 16 ? IRON[1] : volcano(x, b);
    },
    2,
  );
  sheet.rect(u - 22, 13, 44, 3, COPPER[1], 5);
}

/** The way in: two iron leaves bound with copper, a fire on a shield above them. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-37, 0, 74, 60, (a, b) => (isInArch(a - 36.5, b, 37, 62) ? SOOT[0] : null), 3);
  sheet.rect(-33, 0, 66, 56, (a, b) => (isInArch(a - 32.5, b, 33, 57) ? SAND : null), 4);
  sheet.rect(
    -29,
    0,
    58,
    52,
    (a, b) => {
      const x = Math.abs(a - 28.5);
      if (!isInArch(a - 28.5, b, 29, 53)) {
        return null;
      }
      const isStrap = b % 17 > 12;
      if (x < 1) {
        return INK;
      }
      if (isStrap) {
        return x % 7 < 2 && b % 17 === 15 ? COPPER[2] : COPPER[1];
      }
      return x > 3 && x < 6 && b > 18 && b < 29
        ? SAND
        : Math.floor(x) % 10 === 9
          ? IRON[0]
          : IRON[1];
    },
    4,
  );
  sheet.rect(
    -12,
    42,
    24,
    24,
    (a, b) => {
      const far = Math.hypot(a - 11.5, b - 11.5);
      if (far > 12) {
        return null;
      }
      return far > 10.4 ? COPPER[2] : (flame(a - 11.5, b - 2, 14, 18) ?? SOOT[0]);
    },
    8,
  );
  for (const u of [-132, -80, 80, 132]) {
    bay(sheet, u);
  }
  return model;
}

/** A dial of the great furnace, its needle in the red. */
function gauge(sheet: WallSheet, u: number, z: number): void {
  sheet.rect(
    u - 8,
    z - 8,
    16,
    16,
    (a, b) => {
      const [x, y] = [a - 7.5, b - 7.5];
      const far = Math.hypot(x, y);
      if (far > 8) {
        return null;
      }
      if (far > 6.3) {
        return COPPER[1];
      }
      const isNeedle = x > -1 && y > -1 && Math.abs(x - y) < 1.2;
      return isNeedle ? INK : x > 2 && y > -2 && far > 4 ? FIRE[3] : "#f6ead2";
    },
    7,
  );
}

/** Behind the champion: the mouth of the great furnace, its bellows and its tanks. */
function furnaceWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  // The flues, up to the roof.
  for (const u of [-44, 26]) {
    sheet.rect(u, 40, 18, 25, (a, b) => (b % 12 < 2 ? IRON[0] : a < 5 ? COPPER[2] : COPPER[1]), 4);
  }
  sheet.rect(
    -60,
    0,
    120,
    62,
    (a, b) => {
      const x = a - 59.5;
      if ((x / 60) ** 2 + (b / 62) ** 2 > 1) {
        return null;
      }
      const isEdge = (x / 56) ** 2 + (b / 58) ** 2 > 1;
      return isEdge
        ? SOOT[0]
        : grain(Math.floor((a + (b >> 3) * 7) / 14), b >> 3, 9) > 0.7
          ? SOOT[2]
          : SOOT[1];
    },
    5,
  );
  sheet.rect(
    -36,
    3,
    72,
    48,
    (a, b) =>
      isInArch(a - 35.5, b, 36, 48) && !isInArch(a - 35.5, b - 1, 28, 39) ? IRON[0] : null,
    7,
  );
  sheet.rect(
    -34,
    4,
    68,
    45,
    (a, b) => {
      const x = a - 33.5;
      if (!isInArch(x, b, 34, 45)) {
        return null;
      }
      const isRivet = Math.hypot((Math.abs(x) % 11) - 5, (b % 11) - 5) < 1.5;
      return isInArch(x, b, 28, 39) ? null : isRivet ? COPPER[2] : IRON[1];
    },
    8,
  );
  // Flames side by side, each layer before the next.
  sheet.rect(
    -28,
    4,
    56,
    39,
    (a, b) => {
      const x = a - 27.5;
      if (!isInArch(x, b, 28, 39)) {
        return null;
      }
      for (const [at, wide, high] of [
        [-15, 17, 20],
        [13, 19, 23],
        [0, 22, 33],
        [-21, 14, 26],
        [21, 13, 17],
      ] as const) {
        const tone = flame(x - at, b, wide, high);
        if (tone !== null) {
          return tone;
        }
      }
      return b < 9 ? FIRE[2] : b < 24 ? "#a8342c" : "#6d2630";
    },
    6,
  );
  sheet.rect(-42, 0, 84, 4, COPPER[1], 11);
  for (const u of [-50, 50]) {
    gauge(sheet, u, 24);
  }
  for (const u of [-150, -112, 76, 114]) {
    // A tank on two hoops, a pipe to the roof and a glowing slot.
    sheet.rect(u + 12, 46, 10, 14, COPPER[0], 5);
    sheet.rect(
      u,
      0,
      34,
      48,
      (a, b) => {
        const x = Math.abs(a - 16.5);
        if (b > 40 && Math.hypot(x, (b - 40) * 2) > 17) {
          return null;
        }
        const isHoop = b % 16 === 9 || b % 16 === 10;
        const isSlot = x < 9 && b > 14 && b < 22;
        return isSlot
          ? a % 4 === 0
            ? IRON[0]
            : FIRE[b > 18 ? 1 : 2]
          : isHoop
            ? COPPER[1]
            : a < 9
              ? IRON[2]
              : a > 27
                ? IRON[0]
                : IRON[1];
      },
      7,
    );
  }
  return model;
}

const MAGMA_ROWS = halfTurn([
  "..............",
  "..............",
  "..............",
  "..............",
  "..............",
  "..............",
  "..mmmm........",
  "..mmmm...mm...",
]);
const isMagma = (x: number, y: number): boolean => MAGMA_ROWS[y]?.[x] === "m";
/** The causeway between both vats. */
const isCauseway = (x: number, y: number): boolean => x > 5 && x < 8 && y > 5 && y < 10;

/**
 * Firebricks, an iron kerb on each side that overlooks the magma.
 * `sides`: the back, the right, the front and the left of the cell, as the map is drawn.
 */
function floorCell(sides: readonly boolean[], isIron: boolean): VoxelModel {
  const model = new VoxelModel();
  for (let x = 0; x < CELL; x++) {
    for (let y = 0; y < CELL; y++) {
      const edge = Math.min(
        ...[y, CELL - 1 - x, CELL - 1 - y, x].map((far, at) => (sides[at] ? far : CELL)),
      );
      const isJoint = x === 0 || y === 0;
      const tile = isIron
        ? isJoint
          ? "#6d6a72"
          : (x + y) % 8 === 0 && x % 2 === 0
            ? "#b5b3b8"
            : "#9c9aa2"
        : isJoint || (y % 12 === 0 && x > 0) || x === (y < 12 ? 12 : 6)
          ? isJoint
            ? JOINT
            : "#9f908a"
          : TILE[y < 12 ? 0 : 1];
      const tone = edge < 2 ? FIRE[edge === 0 ? 1 : 2] : edge < 5 ? IRON[edge === 4 ? 0 : 1] : tile;
      model.set(x - CELL / 2, CELL / 2 - 1 - y, 0, tone);
    }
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
  id: `arene-feu-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const FLOORS = new Map<string, Prop>();

/** The floor of a cell, one model for all those with the same kerbs. */
function floorAt(x: number, y: number): Prop {
  const isIron = isCauseway(x, y);
  const sides = [isMagma(x, y - 1), isMagma(x + 1, y), isMagma(x, y + 1), isMagma(x - 1, y)];
  const key = `${isIron ? "fer" : "brique"}-${sides.map(Number).join("")}`;
  const known = FLOORS.get(key) ?? own(`sol-${key}`, "Sol", 0, () => floorCell(sides, isIron));
  FLOORS.set(key, known);
  return known;
}

/** A ladle hung in its gantry, tipped: the metal runs into the vat in front of it. */
function ladle(): VoxelModel {
  const model = new VoxelModel();
  for (const side of [-1, 1]) {
    const x = side * 20;
    model.box([x - 3, -8, 0], [x + 2, 9, 2], IRON[0]);
    limb(model, [x, -5, 2], [x, 1, 30], 1.8, 1.6, IRON[1]);
    limb(model, [x, 7, 2], [x, 1, 30], 1.8, 1.6, IRON[0]);
    blob(model, [x, 1, 24], [3.4, 3.4, 3.4], COPPER[1]);
  }
  model.box([-23, -1, 31], [22, 2, 34], IRON[1]);
  model.box([-23, -1, 34], [22, 2, 34], IRON[2]);
  // The bucket, turned about its axle; `along` goes from its foot to its lip.
  const [cos, sin] = [Math.cos(0.62), Math.sin(0.62)];
  for (let x = -14; x < 14; x++) {
    for (let y = -20; y < 20; y++) {
      for (let z = 4; z < 44; z++) {
        const [v, w] = [y + 0.5 - 1, z + 0.5 - 23];
        const along = w * cos - v * sin;
        const aside = w * sin + v * cos;
        const far = Math.hypot(x + 0.5, aside);
        const radius = 10.5 + along * 0.14;
        if (along < -12 || along > 9 || far > radius) {
          continue;
        }
        const isMelt = far < radius - 2;
        if (isMelt && along > 6) {
          continue;
        }
        const isHoop = along > 7 || Math.abs(along + 6) < 1.2;
        model.set(
          x,
          y,
          z,
          isMelt && along > 3 ? FIRE[1] : isHoop ? COPPER[1] : x < -3 ? IRON[2] : IRON[1],
        );
      }
    }
  }
  // What it pours, as far as the surface of the magma.
  for (let step = 0; step <= 30; step++) {
    const down = step / 30;
    const y = -12.5 - Math.sqrt(down) * 5;
    const z = 25 - down * 28;
    for (let x = -4; x < 4; x++) {
      const tone = Math.abs(x + 0.5) < 2 ? FIRE[0] : Math.abs(x + 0.5) < 3 ? FIRE[1] : FIRE[2];
      model.box([x, Math.round(y) - 1, Math.round(z) - 1], [x, Math.round(y), Math.round(z)], tone);
    }
  }
  return model;
}

/** A squat chimney of brick, a fire behind each of its four mouths. */
function chimney(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 2], SOOT[2]);
  for (let z = 3; z < 38; z++) {
    const half = z < 18 ? 9 : z < 25 ? 9 - Math.ceil((z - 17) * 0.45) : 5;
    for (let x = -half; x < half; x++) {
      for (let y = -half; y < half; y++) {
        const isFace = x === -half || x === half - 1 || y === -half || y === half - 1;
        if (!isFace && z > 30 && Math.max(Math.abs(x + 0.5), Math.abs(y + 0.5)) < half - 2) {
          model.set(x, y, 31, INK);
          continue;
        }
        const across = y === -half || y === half - 1 ? x : y;
        const isHoop = z === 18 || z === 27 || z > 35;
        model.set(x, y, z, isHoop ? IRON[z > 35 ? 1 : 0] : bricks(across + 8, z * 1.6));
      }
    }
  }
  for (let a = -5; a < 5; a++) {
    for (let b = 0; b < 11; b++) {
      if (!isInArch(a + 0.5, b, 5, 11)) {
        continue;
      }
      const isRim = !isInArch(a + 0.5, b, 3.9, 9.9);
      const tone = isRim ? IRON[0] : (flame(a + 0.5, b, 8, 9) ?? "#8a2c2c");
      for (const face of [-9, 8]) {
        model.set(a, face, 4 + b, tone);
        model.set(face, a, 4 + b, tone);
      }
    }
  }
  return model;
}

/** Coal in an iron tray, the heart of it alight: one leans on it or shoots over. */
function embers(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -8, 0], [9, 7, 1], IRON[0]);
  for (let lump = 0; lump < 34; lump++) {
    const angle = lump * 2.39996;
    const reach = Math.sqrt(lump / 34);
    const [x, y] = [Math.cos(angle) * reach * 8, Math.sin(angle) * reach * 6];
    const size = 2 + grain(lump, 1, 3) * 1.2;
    const isLit = reach < 0.75 && lump % 3 !== 0;
    blob(
      model,
      [x, y, 3 + (1 - reach) * 8],
      [size, size, size],
      isLit ? FIRE[lump % 4 === 0 ? 1 : 2] : SOOT[lump % 3 === 0 ? 1 : 0],
      3,
    );
  }
  for (const [from, to] of [
    [
      [-11, -9],
      [10, -8],
    ],
    [
      [-11, 7],
      [10, 8],
    ],
    [
      [-11, -9],
      [-10, 8],
    ],
    [
      [9, -9],
      [10, 8],
    ],
  ] as const) {
    model.box([from[0], from[1], 0], [to[0], to[1], 4], IRON[1]);
    model.box([from[0], from[1], 5], [to[0], to[1], 5], IRON[2]);
  }
  return model;
}

/** A fat pipe that comes out of the floor and goes back into it, a wheel on top. */
function conduit(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-7, 7]) {
    blob(model, [x, 0, 1], [5.6, 5.6, 1.6], IRON[0], 3);
    limb(model, [x, 0, 1], [x * 0.9, 0, 8], 3.6, 3.6, COPPER[1]);
  }
  limb(model, [-6, 0, 10], [6, 0, 10], 3.8, 3.8, COPPER[1]);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== COPPER[1]) {
      return null;
    }
    return z > 11 ? COPPER[2] : y > 1 ? COPPER[0] : null;
  });
  model.box([-3, -5, 6], [-2, 4, 14], IRON[1]);
  model.box([1, -5, 6], [2, 4, 14], IRON[1]);
  limb(model, [0, 0, 13], [0, 0, 18], 1, 1, IRON[2]);
  for (let x = -6; x < 6; x++) {
    for (let y = -6; y < 6; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      const isSpoke = x === 0 || y === 0 || x === -1 || y === -1;
      if (far < 6 && (far > 4 || isSpoke)) {
        model.set(x, y, 18, FIRE[3]);
      }
    }
  }
  return model;
}

const LADLE = own("poche", "Poche de coulée", 1.5, ladle, [2, 1]);

/**
 * A forge over two vats of magma set askew, a causeway between them: the shortest way, and the one
 * where the smallest push throws into the fire. Along the stands the way round is safe, longer, and
 * broken by chimneys to hide behind.
 */
export const sheet: MapSheet = {
  id: "arene-feu",
  isShipped: true,
  name: "Arène Feu",
  region: "Lieux communs",
  place: "Les Arènes de type Feu de toutes les régions.",
  intent:
    "Une forge bâtie sur deux cuves de magma décalées. La chaussée qui passe entre les deux est le chemin le plus court, mais la moindre poussée y jette dans le feu ; le tour par les gradins est sûr, plus long, et coupé de cheminées où s'abriter.",
  cast: [
    ["pikachu", 8, 4, 0, "south"],
    ["growlithe", 5, 4, 0, "south"],
    ["bulbasaur", 1, 5, 0, "south"],
    ["charizard", 7, 8, 1, "north"],
    ["ninetales", 9, 11, 1, "north"],
    ["magmar", 12, 9, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "volcanic-rock", halves: 2 }),
    // The floor is laid over the rock; its sides show around the vats and under the causeway.
    grounds: MAGMA_ROWS.map((row) => row.replaceAll(".", "N")),
    heights: MAGMA_ROWS.map((row, y) =>
      [...row].map((_, x) => (isCauseway(x, y) ? "3" : "2")).join(""),
    ),
    objects: [
      "..............",
      "b............b",
      "..............",
      ".k.......h....",
      "............f.",
      "..l.....k.....",
      "..............",
      "............h.",
      ".h............",
      "..............",
      ".....k....m...",
      ".f............",
      "....h.......k.",
      "..............",
      "b............b",
      "..............",
    ],
    legend: {
      b: { prop: kit("arene-feu") },
      l: { prop: LADLE },
      m: { prop: LADLE, turns: 2 },
      k: { prop: own("cheminee", "Cheminée de brique", 1.5, chimney) },
      h: { prop: own("braises", "Bac de braises", 0.5, embers) },
      f: { prop: own("conduit", "Conduit", 0.5, conduit) },
    },
    // Laid as scenery: the objects stand on these bricks, and the game paints its colours over them.
    scenery: rectangle(0, 0, WIDTH, HEIGHT)
      .filter(({ x, y }) => !isMagma(x, y))
      .map(({ x, y }) => ({ x, y, prop: floorAt(x, y) })),
    walls: roomWalls("arene-feu", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 5)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 19)],
      "y-max": ["fourneau", "Grand fourneau", furnaceWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
