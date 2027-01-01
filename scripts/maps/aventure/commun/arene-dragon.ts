import { type Vector, type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp, shade } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 74;
const NIGHT: Ramp = ["#1f2a52", "#2e3d72", "#4a5d9a"];
const GOLD: Ramp = ["#9a6a2c", "#dba544", "#ffdf8c"];
const RED: Ramp = ["#6d2230", "#8f2e38", "#b54a46"];
const IVORY: Ramp = ["#b9a98d", "#d9ccb0", "#f3ead2"];
const PEARL: Ramp = ["#4c8fc4", "#8fd0ea", "#e9fbff"];
const INK = "#171a33";
/** Painted by `shade` once the shape is done. */
const MATTER: VoxelColor = "#ff00ff";
const CAP: readonly VoxelColor[] = [GOLD[0], GOLD[1], GOLD[1], GOLD[2]];
const FLAG = ["#bdb8b9", "#aea9ad"] as const;
const JOINT = "#878390";

const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** How near one is to the lower rim of a scale, 0 on it: rows of scales, one row in two shifted. */
function scaleRim(a: number, b: number, size: number): number {
  const row = Math.floor(b / (size / 2));
  const x = wrap(a + (row % 2) * (size / 2), size) - size / 2 + 0.5;
  const y = wrap(b, size / 2);
  return Math.abs(Math.hypot(x, y - size / 2) - size / 2 + 0.6);
}

/** Red lacquer in great scales, between night-blue pillars ringed with gold. */
function shrine(a: number, b: number): VoxelColor {
  const beat = wrap(a, 56);
  if (beat < 12) {
    const isRing = (b > 14 && b < 18) || (b > 56 && b < 60) || b < 3;
    const light = beat < 1 || beat > 10 ? NIGHT[0] : beat < 5 ? NIGHT[2] : NIGHT[1];
    return isRing ? (beat < 5 ? GOLD[2] : GOLD[1]) : light;
  }
  if (b < 17) {
    return b > 14 ? GOLD[1] : b < 2 ? INK : wrap(beat, 11) === 1 ? NIGHT[0] : NIGHT[1];
  }
  if (b > 58) {
    return b < 61 ? GOLD[1] : wrap(a, 8) < 4 ? NIGHT[1] : NIGHT[0];
  }
  return scaleRim(beat, b - 17, 22) < 0.8 ? RED[0] : RED[1];
}

const STAND: StandLook = {
  // Gold waves one behind the other.
  parapet: (a, b) => {
    if (b > 12) {
      return GOLD[1];
    }
    const rim = scaleRim(a, b - 1, 16);
    return b < 2 ? INK : rim < 0.9 ? GOLD[1] : NIGHT[1];
  },
  step: [IVORY[0], IVORY[1]],
  seat: [RED[2], RED[1]],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: shrine },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: shrine });

/** A long hanging: night, two gold hems and a row of waves at its foot. No mark on it. */
function hanging(sheet: WallSheet, u: number): void {
  sheet.rect(
    u - 10,
    14,
    20,
    46,
    (a, b) => {
      if (b < 8 && Math.abs(a - 9.5) > b * 1.3) {
        return null;
      }
      const isHem = a < 2 || a > 17;
      const isWave = b > 8 && b < 24 && scaleRim(a + 2, b, 10) < 0.8;
      return isHem || b === 26 || b === 28 ? GOLD[1] : isWave ? GOLD[2] : NIGHT[1];
    },
    4,
  );
  sheet.rect(u - 13, 60, 26, 3, GOLD[2], 6);
}

/** The head of a dragon from the side, `a` towards its muzzle: horn, brow, jaw. */
function profile(a: number, b: number): VoxelColor | null {
  const isSkull = (a / 8) ** 2 + (b / 6) ** 2 < 1;
  const isMuzzle = a > 2 && a < 17 && b > -4 && b < 3.5 - (a - 2) * 0.12;
  const isNose = Math.hypot(a - 15, b - 2) < 2.6;
  const isJaw = a > 0 && a < 14 && b > -8 + a * 0.1 && b < -5 + a * 0.06;
  const horn = -6 - a;
  const isHorn = horn > 0 && horn < 15 && Math.abs(b - 4 - horn * 0.55) < 2.3 - horn * 0.13;
  const beard = a > -4 && a < 3 && b < -4 && b > -12 + Math.abs(a + 1) * 2.4;
  if (Math.hypot(a - 3, b - 2) < 1.5) {
    return RED[2];
  }
  if (isHorn) {
    return GOLD[2];
  }
  return isSkull || isMuzzle || isNose ? GOLD[1] : isJaw || beard ? GOLD[0] : null;
}

/** Behind the champion: on a disc of night, a gold dragon wound on itself around its pearl. */
function dragonWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-64, 0, 128, 12, (_, b) => (b > 9 ? GOLD[1] : b < 2 ? INK : IVORY[0]), 9);
  sheet.rect(-50, 12, 100, 5, (_, b) => (b > 3 ? IVORY[2] : IVORY[1]), 7);
  const [size, middle] = [33, 38];
  sheet.rect(
    -size,
    middle - size + 3,
    size * 2,
    size * 2 - 6,
    (a, b) => {
      const [x, y] = [a - size + 0.5, b - size + 3.5];
      const far = Math.hypot(x, y);
      if (far > size) {
        return null;
      }
      if (far > size - 3) {
        return far > size - 1.2 ? GOLD[0] : GOLD[2];
      }
      if (far < 6) {
        return Math.hypot(x + 2, y - 2) < 2 ? PEARL[2] : far < 4.6 ? PEARL[1] : PEARL[0];
      }
      const head = profile(x - 2, y - 20);
      if (head !== null) {
        return head;
      }
      // One turn and a half, from the tail by the pearl to the neck.
      const turn = wrap(Math.atan2(y, x) - Math.PI / 2, 2 * Math.PI) / (2 * Math.PI);
      for (const lap of [0, 1]) {
        const along = lap + turn;
        if (along > 1.04 && lap === 1) {
          continue;
        }
        const ring = 10.5 + along * 10.5;
        const thick = 1 + along * 2.8;
        const off = far - ring;
        if (Math.abs(off) < thick) {
          const isBelly = off < -thick * 0.35;
          return isBelly ? GOLD[2] : wrap(along * 46, 2) < 0.7 ? GOLD[0] : GOLD[1];
        }
        // The crest along its back.
        if (off > 0 && off < thick + 2.4 - wrap(along * 24, 1) * 3.4) {
          return RED[2];
        }
      }
      return grain(a >> 1, b >> 1, 6) > 0.975 ? IVORY[2] : NIGHT[0];
    },
    5,
  );
  for (const side of [-1, 1]) {
    guard(model, [side * 52, -11, 12], 0.72);
    for (const away of [84, 116, 148]) {
      hanging(sheet, side * away);
    }
  }
  return model;
}

/** The way in: two red leaves studded with gold, a claw on each side to hold the lintel. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-38, 0, 76, 58, NIGHT[0], 3);
  sheet.rect(-34, 0, 68, 54, GOLD[1], 4);
  sheet.rect(
    -30,
    0,
    60,
    50,
    (a, b) => {
      const x = Math.abs(a - 29.5);
      if (x < 1) {
        return INK;
      }
      const ring = Math.hypot(x - 7, b - 24);
      if (ring < 4.6) {
        return ring > 2.6 ? GOLD[2] : RED[0];
      }
      const isStud = Math.hypot(wrap(x - 1, 9) - 4, wrap(b, 10) - 5) < 1.7;
      return isStud ? GOLD[1] : b < 3 || x > 27 ? RED[0] : RED[2];
    },
    4,
  );
  // A roof over it, its two ends curled up.
  sheet.rect(
    -50,
    49,
    100,
    16,
    (a, b) => {
      const x = Math.abs(a - 49.5);
      const foot = Math.max(0, (x - 26) / 24) ** 2 * 8;
      const top = foot + 9 - (x / 50) * 4;
      return b < foot || b > top
        ? null
        : b < foot + 2
          ? GOLD[1]
          : wrap(a, 6) < 2
            ? NIGHT[0]
            : NIGHT[2];
    },
    9,
  );
  for (const u of [-136, -84, 84, 136]) {
    hanging(sheet, u);
  }
  return model;
}

const HEIGHTS = halfTurn([
  "22222222222222",
  "22222222222222",
  "22222222222222",
  "22222222222222",
  "22222222222222",
  "22223344552222",
  "22223344552222",
  "22226666662222",
]);
const FLOOR = 2;
const heightAt = (x: number, y: number): number => Number(HEIGHTS[y]?.[x] ?? FLOOR);
/** The two pools, a statue in the middle of each. */
const isPool = (x: number, y: number): boolean =>
  (x === 1 || x === 2 || x === 11 || x === 12) && y > 5 && y < 10;

type Look = "sol" | "marche" | "sommet";

/**
 * The stones of a cell. `sides`: the back, the right, the front and the left of the cell, as the map
 * is drawn; gold runs along those from which one goes down.
 */
function stones(look: Look, sides: readonly boolean[]): VoxelModel {
  const model = new VoxelModel();
  for (let x = 0; x < CELL; x++) {
    for (let y = 0; y < CELL; y++) {
      const edge = Math.min(
        ...[y, CELL - 1 - x, CELL - 1 - y, x].map((far, at) => (sides[at] ? far : CELL)),
      );
      const isJoint = x === 0 || y === 0;
      // Scales cut in the steps; plain flags below, two by two.
      const rim = scaleRim(x, y, 12) < 0.55;
      const tone =
        look === "sol"
          ? isJoint
            ? JOINT
            : (FLAG[(x < 12 ? 0 : 1) ^ (y < 12 ? 0 : 1)] ?? FLAG[0])
          : isJoint
            ? "#948a90"
            : rim
              ? "#aaa0a3"
              : look === "sommet"
                ? "#d0c7c6"
                : "#c0b6b6";
      model.set(x - CELL / 2, CELL / 2 - 1 - y, 0, edge < 3 ? GOLD[edge === 2 ? 0 : 1] : tone);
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
  id: `arene-dragon-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const STONES = new Map<string, Prop>();

/** The stones of a cell, one model for all those that look alike. */
function stonesAt(x: number, y: number): Prop {
  const height = heightAt(x, y);
  const look: Look = height === FLOOR ? "sol" : height === 6 ? "sommet" : "marche";
  const sides = [
    [x, y - 1],
    [x + 1, y],
    [x, y + 1],
    [x - 1, y],
  ].map(([u = 0, v = 0]) => heightAt(u, v) < height || isPool(u, v));
  const key = `${look}-${sides.map(Number).join("")}`;
  const known = STONES.get(key) ?? own(`dalles-${key}`, "Dalles", 0, () => stones(look, sides));
  STONES.set(key, known);
  return known;
}

/** A horned head that looks towards -y, `size` 1 being a cell wide. */
function dragonHead(model: VoxelModel, [x, y, z]: Vector, size: number): void {
  const at = (u: number, v: number, w: number): Vector => [
    x + u * size,
    y + v * size,
    z + w * size,
  ];
  const ball = (centre: Vector, half: Vector, color: VoxelColor): void =>
    blob(model, at(...centre), [half[0] * size, half[1] * size, half[2] * size], color, 2.6);
  // The mane first: what comes next stands out of it.
  for (let lock = -3; lock <= 3; lock++) {
    const angle = (lock * Math.PI) / 7;
    limb(
      model,
      at(Math.sin(angle) * 4, 3, Math.cos(angle) * 4),
      at(Math.sin(angle) * 9.5, 9, Math.cos(angle) * 8 + 1),
      2.2 * size,
      0.7,
      RED[lock % 2 === 0 ? 2 : 1],
    );
  }
  ball([0, 0, 0], [5.6, 6, 5], MATTER);
  ball([0, -7, -1], [3.8, 6, 2.6], MATTER);
  ball([0, -11.5, 0.6], [3.2, 2, 2.2], MATTER);
  ball([0, -6, -4.6], [3, 5.4, 1.3], GOLD[0]);
  for (const side of [-1, 1]) {
    ball([side * 3.6, -3.4, 3.2], [2, 3, 1.3], GOLD[2]);
    ball([side * 3.9, -4.6, 1.2], [1.3, 1.5, 1.3], RED[2]);
    limb(model, at(side * 3, 2, 4), at(side * 6, 8, 9), 1.8 * size, 1.3 * size, IVORY[1]);
    limb(model, at(side * 6, 8, 9), at(side * 6.5, 9, 15), 1.3 * size, 0.7, IVORY[2]);
    // The whiskers.
    limb(model, at(side * 2.6, -12, 0), at(side * 8, -11, -2), 0.8, 0.8, GOLD[2]);
    limb(model, at(side * 8, -11, -2), at(side * 9.5, -8, -7), 0.8, 0.6, GOLD[2]);
  }
}

const gild = (model: VoxelModel): void =>
  shade(model, MATTER, GOLD, { rough: 0, light: 0.35, shade: -0.25 });

/** The bust of a dragon on its base. */
function guard(model: VoxelModel, [x, y, z]: Vector, size: number): void {
  const wide = Math.round(9 * size);
  const base = Math.round(9 * size);
  model.box([x - wide, y - wide, z], [x + wide - 1, y + wide - 1, z + 1], NIGHT[0]);
  model.box([x - wide + 1, y - wide + 1, z + 2], [x + wide - 2, y + wide - 2, z + base], NIGHT[1]);
  model.box([x - wide, y - wide, z + base], [x + wide - 1, y + wide - 1, z + base], GOLD[1]);
  limb(
    model,
    [x, y + 4 * size, z + base],
    [x, y + 5 * size, z + base + 9 * size],
    6 * size,
    5 * size,
    MATTER,
  );
  limb(
    model,
    [x, y + 5 * size, z + base + 9 * size],
    [x, y + size, z + base + 17 * size],
    5 * size,
    4.4 * size,
    MATTER,
  );
  // The pale scales of its throat.
  for (let step = 1; step < 5; step++) {
    blob(
      model,
      [x, y - (1.4 - Math.abs(step - 2) * 0.3) * size, z + base + step * 3 * size],
      [3.6 * size, 2 * size, 1 * size],
      IVORY[2],
    );
  }
  dragonHead(model, [x, y, z + base + 19 * size], size);
  gild(model);
}

function guardStatue(): VoxelModel {
  const model = new VoxelModel();
  guard(model, [0, 1, 0], 0.95);
  return model;
}

/** A long dragon that comes out of the pool, winds once around a rock and looks at the room. */
function greatDragon(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, wide, high] of [
    [0, 2, 12, 16],
    [-9, -7, 8, 7],
    [10, 8, 9, 9],
    [10, -9, 6, 5],
  ] as const) {
    blob(model, [x, y, 0], [wide, wide * 0.9, high], NIGHT[1], 3);
  }
  model.paint((x, y, z) => {
    const up = !model.has(x, y, z + 1);
    return up ? NIGHT[2] : x - y > 6 ? NIGHT[0] : null;
  });
  const path: Vector[] = [];
  for (let step = 0; step <= 60; step++) {
    const along = step / 60;
    const angle = -Math.PI * 0.2 + along * Math.PI * 2.7;
    const reach = 17 - along * 9;
    path.push([Math.cos(angle) * reach, Math.sin(angle) * reach + 1, 2 + along ** 1.25 * 32]);
  }
  for (const [step, [x, y, z]] of path.entries()) {
    const along = step / 60;
    const radius = 2 + Math.sin(Math.min(1, along * 1.25) * Math.PI * 0.62) * 3.2;
    blob(model, [x, y, z], [radius, radius, radius], MATTER);
    if (step % 4 === 2 && step < 56) {
      blob(model, [x, y, z + radius], [1.3, 1.3, 2.2], RED[2]);
    }
  }
  limb(model, [0, -4, 33], [0, -8, 39], 4.6, 4.4, MATTER);
  dragonHead(model, [0, -9, 40], 0.95);
  // A paw that holds the pearl over the water.
  limb(model, [8, -6, 16], [7, -15, 14], 2.2, 1.6, MATTER);
  gild(model);
  blob(model, [6, -18, 14], [3.6, 3.6, 3.6], PEARL[1]);
  blob(model, [5, -19, 16], [1.4, 1.4, 1.4], PEARL[2]);
  return model;
}

/** A round pillar, night below and ivory above, gold rings between. */
function pillar(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 2], IVORY[0]);
  model.box([-9, -9, 3], [8, 8, 4], IVORY[2]);
  for (let z = 5; z < 40; z++) {
    const isRing = z === 5 || z === 12 || z === 33 || z === 39;
    const radius = isRing ? 7.6 : 6.6;
    for (let x = -8; x < 8; x++) {
      for (let y = -8; y < 8; y++) {
        if (Math.hypot(x + 0.5, y + 0.5) > radius) {
          continue;
        }
        const light = x - y * 0.4;
        const ramp = isRing ? GOLD : z < 12 || z > 33 ? RED : NIGHT;
        model.set(x, y, z, light < -3 ? ramp[2] : light > 4 ? ramp[0] : ramp[1]);
      }
    }
  }
  model.box([-9, -9, 40], [8, 8, 41], GOLD[1]);
  model.box([-10, -10, 42], [9, 9, 43], IVORY[2]);
  return model;
}

/** A gold claw that holds a pearl. */
function pearl(): VoxelModel {
  const model = new VoxelModel();
  model.box([-8, -8, 0], [7, 7, 1], NIGHT[0]);
  model.box([-7, -7, 2], [6, 6, 8], NIGHT[1]);
  model.box([-8, -8, 9], [7, 7, 10], GOLD[1]);
  for (let claw = 0; claw < 4; claw++) {
    const angle = (claw * Math.PI) / 2 + Math.PI / 4;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 3, v * 3, 11], [u * 8, v * 8, 17], 1.8, 1.6, MATTER);
    limb(model, [u * 8, v * 8, 17], [u * 5.6, v * 5.6, 25], 1.6, 0.8, MATTER);
  }
  gild(model);
  blob(model, [0, 0, 20], [6.6, 6.6, 6.6], PEARL[1]);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== PEARL[1]) {
      return null;
    }
    const isGlint = Math.hypot(x + 3, y + 3.5, z - 23.5) < 2.6;
    return isGlint ? PEARL[2] : x - y + (20 - z) > 6 ? PEARL[0] : null;
  });
  return model;
}

/** A chest left open on its coins: one leans on it or shoots over. */
function offering(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -5, 0], [9, 6, 8], RED[1]);
  for (const x of [-10, -1, 8]) {
    model.box([x, -6, 0], [x + 1, 7, 8], GOLD[1]);
  }
  model.box([-9, -4, 8], [8, 5, 8], GOLD[0]);
  for (let coin = 0; coin < 26; coin++) {
    const angle = coin * 2.39996;
    const reach = Math.sqrt(coin / 26);
    blob(
      model,
      [Math.cos(angle) * reach * 8, Math.sin(angle) * reach * 4 + 0.5, 9 + (1 - reach) * 3],
      [1.9, 1.9, 0.9],
      GOLD[coin % 3 === 0 ? 2 : 1],
    );
  }
  blob(model, [3, -1, 12], [1.8, 1.8, 1.8], PEARL[1]);
  // The lid, tipped back.
  for (let z = 9; z < 15; z++) {
    model.box([-10, 7 + ((z - 9) >> 1), z], [9, 8 + ((z - 9) >> 1), z], z > 13 ? GOLD[1] : RED[2]);
  }
  for (const [x, y] of [
    [-8, -9],
    [4, -8],
    [7, -10],
  ] as const) {
    blob(model, [x, y, 0.5], [1.9, 1.9, 0.9], GOLD[2]);
  }
  return model;
}

/**
 * A sanctuary around a stair in two flights, wound like a dragon asleep. Each camp has the foot of
 * one flight and turns right round the top to get there; from up there one sees everything and jumps
 * down anywhere, but the way back up starts again from the foot.
 */
export const sheet: MapSheet = {
  id: "arene-dragon",
  isShipped: true,
  name: "Arène Dragon",
  region: "Lieux communs",
  place: "Les Arènes de type Dragon de toutes les régions.",
  intent:
    "Un sanctuaire autour d'un escalier à deux volées, enroulé comme un dragon qui dort. Chaque camp a le pied d'une volée et doit faire le tour pour gagner le sommet ; de là-haut on voit tout et on saute où l'on veut, mais pour remonter il faut tout recommencer.",
  cast: [
    ["pikachu", 7, 4, 0, "south"],
    ["dragonair", 7, 5, 0, "south"],
    ["bulbasaur", 3, 6, 0, "south"],
    ["dragonite", 7, 8, 1, "north"],
    ["altaria", 10, 9, 1, "north"],
    ["garchomp", 5, 11, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "slab", halves: 2 }),
    grounds: HEIGHTS.map((row, y) =>
      [...row].map((_, x) => (isPool(x, y) ? "w" : heightAt(x, y) > FLOOR ? "k" : "V")).join(""),
    ),
    heights: HEIGHTS,
    objects: [
      "..............",
      "p............p",
      "..............",
      "..c......o.c..",
      "...g..........",
      "...........o..",
      "..............",
      "..............",
      ".d.........e..",
      "..............",
      "..o...........",
      "..........h...",
      "..c.o......c..",
      "..............",
      "p............p",
      "..............",
    ],
    legend: {
      p: { prop: own("perle", "Perle", 1, pearl) },
      c: { prop: own("colonne", "Colonne", 1.5, pillar) },
      g: { prop: own("gardien", "Dragon gardien", 1.5, guardStatue) },
      h: { prop: own("gardien", "Dragon gardien", 1.5, guardStatue), turns: 2 },
      o: { prop: own("offrande", "Coffre d'offrandes", 0.5, offering) },
      d: { prop: own("grand-dragon", "Grand dragon", 2, greatDragon, [2, 2]), turns: 1 },
      e: { prop: own("grand-dragon", "Grand dragon", 2, greatDragon, [2, 2]), turns: 3 },
    },
    // Laid as scenery: the objects stand on these stones, and the game paints its colours over them.
    scenery: rectangle(0, 0, WIDTH, HEIGHT)
      .filter(({ x, y }) => !isPool(x, y))
      .map(({ x, y }) => ({ x, y, prop: stonesAt(x, y) })),
    walls: roomWalls("arene-dragon", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 11)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 29)],
      "y-max": ["dragon", "Dragon d'or", dragonWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
