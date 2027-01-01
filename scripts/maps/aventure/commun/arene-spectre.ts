import { type Vector, type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 70;
const WOOD: Ramp = ["#2b2430", "#43343f", "#654c50"];
const PAPER: Ramp = ["#33474f", "#3f5760", "#54707a"];
const PLASTER = "#8d8c80";
const WINE: Ramp = ["#5b2c40", "#8a4156", "#b56a70"];
const BONE: Ramp = ["#8f8a7c", "#c2bca6", "#ece5cb"];
const STONE: Ramp = ["#5d6670", "#858f95", "#b1b9b7"];
const MOSS: Ramp = ["#4b6350", "#698163", "#8fa47b"];
const BRASS: Ramp = ["#7a5a33", "#b18a4a", "#e2c078"];
const WAX: Ramp = ["#b99a68", "#dfc58f", "#f3e2b4"];
/** The fire of the place burns cold. */
const WISP = ["#d6ffe2", "#6fe8bd", "#2fae9a"] as const;
/** The candles, them, burn as candles do. */
const FLAME = ["#fff6c2", "#ffd45e", "#f29a3e"] as const;
const FOG = ["#9fc4b4", "#7ba99f", "#5a877f"] as const;
const INK = "#1f1a26";
const CAP: readonly VoxelColor[] = [WOOD[0], WOOD[1], WOOD[1], WOOD[2]];
/** One flag a cell, pale enough for the blue and the red of the game in a dark room. */
const FLAG = ["#b3af9f", "#93978f"] as const;

const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** Where the paper hangs in shreds and shows the plaster. */
function isTorn(a: number, b: number): boolean {
  const slot = Math.floor(a / 42);
  if (grain(slot, 3, 8) < 0.45) {
    return false;
  }
  const middle = (slot + 0.3 + grain(slot, 1, 8) * 0.4) * 42;
  const top = 50 - grain(slot, 2, 8) * 12;
  const reach = (top - b) * 0.42 * (0.7 + grain(Math.floor(a / 3), slot, 5) * 0.6);
  return b < top && b > 24 && Math.abs(a - middle) < Math.min(reach, 7);
}

/** Dark wainscot, faded paper coming off, a moulding under the roof. */
function manor(a: number, b: number): VoxelColor {
  if (b < 20) {
    const beat = wrap(a, 24);
    const isPanel = beat > 3 && beat < 20 && b > 3 && b < 15;
    const isLip = isPanel && (beat === 4 || b === 14);
    return b > 17 ? WOOD[2] : isLip ? WOOD[0] : isPanel ? "#4c3b45" : WOOD[1];
  }
  if (b > 59) {
    return b === 60 ? WOOD[2] : WOOD[0];
  }
  if (isTorn(a, b)) {
    return PLASTER;
  }
  const [x, y] = [wrap(a, 24) - 11.5, wrap(b, 20) - 10];
  const isFigure = Math.abs(x) * 1.2 + Math.abs(y) < 7 && Math.abs(x) * 1.2 + Math.abs(y) > 3.6;
  return isFigure ? PAPER[2] : wrap(a, 24) < 2 ? PAPER[0] : PAPER[1];
}

const STAND: StandLook = {
  // A dusty hanging, looped up from nail to nail.
  parapet: (a, b) => {
    const beat = wrap(a, 32) - 15.5;
    const drop = 2 + (beat / 16) ** 2 * 7;
    return b > 12
      ? WOOD[2]
      : b < 2
        ? INK
        : b > drop
          ? Math.abs(beat) > 14
            ? BRASS[1]
            : Math.round(b - drop) % 4 === 0
              ? WINE[0]
              : WINE[1]
          : WOOD[0];
  },
  step: [WOOD[0], WOOD[1]],
  seat: [WINE[1], WINE[0]],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: manor },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: manor });

/** A pointed bay: two arcs that meet at the top. */
function isInOgive(a: number, b: number, half: number, top: number): boolean {
  const foot = top - half * 1.5;
  return b < foot
    ? Math.abs(a) < half
    : Math.abs(a) < half * Math.sqrt(Math.max(0, 1 - ((b - foot) / (half * 1.5)) ** 1.7));
}

/** A tall window on the fog, a dead branch behind it, one pane gone. */
function window(sheet: WallSheet, u: number, seed: number): void {
  sheet.rect(u - 20, 21, 40, 40, (a, b) => (isInOgive(a - 19.5, b, 20, 40) ? WOOD[0] : null), 2);
  sheet.rect(
    u - 17,
    23,
    34,
    35,
    (a, b) => {
      const x = a - 16.5;
      if (!isInOgive(x, b, 17, 35)) {
        return null;
      }
      if (Math.abs(x) < 1 || b === 11 || b === 22) {
        return WOOD[1];
      }
      if (x > 1 && x < 10 && b > 11 && b < 22 && seed % 2 === 0) {
        // Broken: the night, and two shards left.
        return b - 12 < 5 - x * 0.7 || 22 - b < (x - 4) * 0.7 ? FOG[0] : INK;
      }
      const branch = Math.abs(x - 12 + b * 0.5 - Math.sin(b * 0.5) * 1.5) < 1.1;
      const twig = b > 15 && Math.abs(x + 4 - (b - 15) * 0.8) < 0.8;
      return branch || twig ? "#3f5a58" : b < 9 ? FOG[0] : b < 24 ? FOG[1] : FOG[2];
    },
    2,
  );
  sheet.rect(u - 21, 20, 42, 3, WOOD[2], 5);
}

/** A cobweb held in a corner; `side` tells which. */
function web(sheet: WallSheet, u: number, z: number, size: number, side: 1 | -1): void {
  sheet.rect(
    side > 0 ? u : u - size,
    z - size,
    size,
    size,
    (a, b) => {
      const [x, y] = [side > 0 ? a : size - 1 - a, size - 1 - b];
      const far = Math.hypot(x, y);
      const turn = Math.atan2(y, x) / (Math.PI / 2);
      const isRay = Math.abs(turn * 4 - Math.round(turn * 4)) * far < 1.3;
      const isRing = far % 6 < 1;
      return far < size && (isRay || isRing) ? "#9fb0ad" : null;
    },
    1,
  );
}

/** A frame that leans, a sheet thrown over the picture. */
function veiledFrame(sheet: WallSheet, u: number, z: number, lean: number): void {
  sheet.rect(
    u - 16,
    z - 18,
    32,
    36,
    (a, b) => {
      const [x, y] = [a - 15.5 + (b - 18) * lean, b - 17.5 - (a - 16) * lean];
      const reach = Math.max(Math.abs(x) / 12, Math.abs(y) / 15);
      if (reach > 1) {
        return null;
      }
      const hem = -3 + Math.sin(a * 0.7) * 2.4 - x * 0.35;
      if (y > hem) {
        return Math.round(x + y * 0.2 + 40) % 6 === 0 ? BONE[0] : y > 11 ? BONE[2] : BONE[1];
      }
      return reach > 0.82 ? BRASS[1] : "#3c3a44";
    },
    3,
  );
}

/** A drop of cold fire, `a` counted from its middle. */
function wisp(a: number, b: number, wide: number, high: number): VoxelColor | null {
  const up = b / high;
  if (up < 0 || up >= 1) {
    return null;
  }
  const x = a - Math.sin(up * 4) * wide * 0.12;
  const half = (wide / 2) * (up < 0.35 ? Math.sqrt(up / 0.35) : ((1 - up) / 0.65) ** 0.8);
  const share = Math.abs(x) / Math.max(half, 0.5) + up * 0.5;
  return Math.abs(x) > half ? null : share < 0.55 ? WISP[0] : share < 1 ? WISP[1] : WISP[2];
}

/** The way in: two warped leaves, one ajar on the dark, and two boards nailed across. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-36, 0, 72, 60, (a, b) => (isInOgive(a - 35.5, b, 36, 62) ? WOOD[0] : null), 3);
  sheet.rect(-32, 0, 64, 56, (a, b) => (isInOgive(a - 31.5, b, 32, 57) ? WOOD[2] : null), 4);
  sheet.rect(
    -28,
    0,
    56,
    52,
    (a, b) => {
      const x = a - 27.5;
      if (!isInOgive(x, b, 28, 52)) {
        return null;
      }
      if (x > -1 && x < 4 - b * 0.05) {
        return INK;
      }
      const isStrap = (b > 8 && b < 12) || (b > 30 && b < 34);
      const isRing = Math.abs(Math.hypot(Math.abs(x) - 8, b - 20) - 3) < 0.9;
      return isRing
        ? BRASS[2]
        : isStrap
          ? "#5d626c"
          : wrap(Math.floor(x), 7) === 0
            ? WOOD[0]
            : WOOD[1];
    },
    4,
  );
  sheet.rect(
    -11,
    43,
    22,
    22,
    (a, b) => {
      const far = Math.hypot(a - 10.5, b - 10.5);
      return far > 11 ? null : far > 9.6 ? BRASS[1] : (wisp(a - 10.5, b - 3, 11, 16) ?? "#2c3440");
    },
    7,
  );
  for (const [slot, u] of [-136, 136].entries()) {
    window(sheet, u, slot);
  }
  veiledFrame(sheet, -82, 42, 0.06);
  veiledFrame(sheet, 82, 40, -0.1);
  web(sheet, -208, 59, 30, 1);
  web(sheet, 208, 59, 26, -1);
  return model;
}

/** Behind the champion: an organ gone silent, its pipes like ribs, cold fires on either side. */
function organWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-66, 0, 132, 20, (a, b) => (b > 16 ? WOOD[2] : a % 22 < 2 ? WOOD[0] : WOOD[1]), 9);
  for (let pipe = -7; pipe <= 7; pipe++) {
    const away = Math.abs(pipe);
    const top = [64, 60, 55, 50, 46, 50, 55, 60][away] ?? 50;
    const u = pipe * 8;
    sheet.rect(
      u - 3,
      18,
      7,
      top - 18,
      (a, b) => {
        const isMouth = b > 4 && b < 8 && a > 1 && a < 5;
        return isMouth ? INK : b > top - 21 ? BONE[2] : a < 2 ? BONE[2] : a < 5 ? BONE[1] : BONE[0];
      },
      6,
    );
  }
  sheet.rect(-64, 30, 128, 3, BRASS[1], 7);
  // The keys, two of them missing.
  sheet.rect(
    -26,
    12,
    52,
    4,
    (a) => (a % 4 === 3 || a === 17 || a === 18 || a === 38 ? INK : WAX[2]),
    12,
  );
  sheet.rect(-28, 8, 56, 4, WOOD[2], 12);
  for (const side of [-1, 1]) {
    // A wine curtain, gathered and frayed.
    sheet.rect(
      side < 0 ? -92 : 68,
      6,
      24,
      55,
      (a, b) => {
        const across = side < 0 ? a : 23 - a;
        const wide = b > 24 ? 9 + ((b - 24) / 31) ** 1.5 * 15 : 10 + (24 - b) * 0.2;
        const isFrayed = b < 2 + grain(Math.floor(across / 3), side, 6) * 11;
        if (across > wide || isFrayed) {
          return null;
        }
        const fold = across % 6;
        return b > 21 && b < 26 ? BRASS[1] : fold === 0 ? WINE[0] : fold === 3 ? WINE[2] : WINE[1];
      },
      5,
    );
    sheet.rect(side < 0 ? -96 : 66, 60, 30, 3, BRASS[1], 7);
    sconce(sheet, side * 110);
    window(sheet, side * 146, side);
  }
  web(sheet, -208, 59, 24, 1);
  web(sheet, 208, 59, 30, -1);
  return model;
}

/** Three cold candles on a bracket. */
function sconce(sheet: WallSheet, u: number): void {
  sheet.rect(u - 9, 28, 18, 2, BRASS[1], 6);
  sheet.rect(u - 1, 22, 2, 7, BRASS[0], 5);
  for (const [away, high] of [
    [-7, 7],
    [0, 10],
    [7, 6],
  ] as const) {
    sheet.rect(u + away - 1, 30, 3, high, WAX[1], 6);
    sheet.rect(u + away - 3, 30 + high, 7, 9, (a, b) => wisp(a - 3, b, 6, 9), 6);
  }
}

const half = CELL / 2;

/** A flag of the floor: whole, cracked, or with a corner gone. */
function flag(tone: 0 | 1, wear: number): VoxelModel {
  const model = new VoxelModel();
  const dark = tone === 0 ? "#8f8b7d" : "#747970";
  for (let x = 0; x < CELL; x++) {
    for (let y = 0; y < CELL; y++) {
      const crack = 6 + Math.round(Math.sin(y * 0.9) * 1.4 + y * 0.4);
      const isCracked = wear === 1 && x === crack && y > 2;
      const isChipped = wear === 2 && x + y < 9 + Math.sin(x * 2) * 1.5;
      const color =
        x === 0 || y === 0
          ? "#6d6f66"
          : isCracked || (isChipped && x + y > 7)
            ? dark
            : isChipped
              ? "#83806f"
              : FLAG[tone];
      model.set(x - half, y - half, 0, color);
    }
  }
  return model;
}

/** The flame of a candle on its wick, seen from all around. */
function candleFlame(model: VoxelModel, [x, y, z]: Vector, size: number): void {
  limb(model, [x, y, z], [x, y, z + 1], 0.7, 0.7, INK);
  const high = size * 4;
  for (let step = 0; step < high; step++) {
    const up = step / high;
    const reach = size * (up < 0.35 ? 0.55 + up * 1.3 : 1 - ((up - 0.35) / 0.65) ** 1.3);
    blob(
      model,
      [x, y, z + 2 + step],
      [Math.max(0.7, reach), Math.max(0.7, reach), 0.7],
      up < 0.4 ? FLAME[0] : up < 0.8 ? FLAME[1] : FLAME[2],
    );
  }
}

/** A curtain on its rod, in shreds. In a row, they make a wall one sees through in places. */
function curtain(seed: number): VoxelModel {
  const model = new VoxelModel();
  const top = 31;
  for (const x of [-12, 10]) {
    model.box([x, -1, 0], [x + 1, 0, top + 1], WOOD[1]);
    model.box([x, -3, 0], [x + 1, 2, 1], WOOD[0]);
  }
  model.box([-12, -1, top + 1], [11, 0, top + 2], BRASS[1]);
  for (let x = -10; x < 10; x++) {
    const strip = Math.floor((x + 10) / 4);
    const hem =
      3 +
      grain(strip, seed, 1) ** 1.5 * 19 +
      Math.abs(wrap(x + 10, 4) - 1.5) * (grain(strip, seed, 2) * 3);
    const fold = Math.round(Math.sin(((x + 10) * Math.PI) / 5) * 1.6);
    for (let z = Math.round(hem); z <= top; z++) {
      const slit = grain(strip, seed, 3) > 0.55 && z < 20 && wrap(x + 10, 4) === 3;
      const hole = Math.hypot((x - 9 + seed * 9) * 1.3, z - 19 - seed * 2) < 3.4;
      if (slit || hole) {
        continue;
      }
      const tone = z > top - 3 ? WINE[0] : fold < -0.5 ? WINE[2] : fold > 0.5 ? WINE[0] : WINE[1];
      model.box([x, fold - 1, z], [x, fold, z], tone);
    }
  }
  return model;
}

/** A standing stone with a round head, moss on it and nothing written. */
function stele(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -7, 0], [9, 6, 2], STONE[0]);
  model.box([-9, -6, 3], [8, 5, 4], STONE[1]);
  for (let x = -8; x < 8; x++) {
    for (let z = 5; z < 31; z++) {
      const far = z < 23 ? Math.abs(x + 0.5) : Math.hypot(x + 0.5, z - 22.5);
      if (far > 8 || (x > 3 && z > 27 - (x - 3))) {
        continue;
      }
      const isMoss = z < 9 + grain(x >> 1, 2, 4) * 7 || (x < -3 && z > 24);
      for (let y = -3; y < 3; y++) {
        const isPanel = y === -3 && far < 5.5 && z > 9;
        model.set(
          x,
          y,
          z,
          isMoss ? MOSS[1] : isPanel ? STONE[1] : far > 7 || z > 28 ? STONE[2] : STONE[1],
        );
      }
      if (far > 5.5 && far < 6.6 && z > 9 && !isMoss) {
        model.set(x, -3, z, STONE[0]);
      }
    }
  }
  blob(model, [-7, -6, 3], [4, 2.5, 2], MOSS[2]);
  blob(model, [6, 5, 3], [4, 2.5, 2.4], MOSS[1]);
  return model;
}

/** A stele fallen in two: one leans on it or shoots over. */
function brokenStele(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -2, 0], [9, 9, 2], STONE[0]);
  for (let x = -8; x < 8; x++) {
    const top = 8 + Math.round((x + 8) * 0.35 + grain(x >> 1, 4, 4) * 2);
    for (let z = 3; z <= top; z++) {
      model.box([x, 1, z], [x, 6, z], z === top ? STONE[2] : z < 6 ? MOSS[1] : STONE[1]);
    }
  }
  // Its head, flat on the ground before it.
  for (let x = -9; x < 8; x++) {
    for (let y = -11; y < 1; y++) {
      const far = y > -4 ? Math.abs(x + 0.5) : Math.hypot(x + 0.5, y + 4);
      if (far < 7.6) {
        const z = 3 + Math.round(x * 0.1);
        model.box([x, y, 0], [x, y, z], far > 6.2 ? STONE[2] : far > 5 ? STONE[0] : STONE[1]);
      }
    }
  }
  blob(model, [-7, 3, 4], [3, 4, 2.4], MOSS[2]);
  return model;
}

/** Candles of all sizes melted together on a dish. */
function candles(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [11, 10, 1.6], BRASS[0], 3);
  blob(model, [0, 0, 2], [9, 8, 1.6], WAX[0]);
  for (const [x, y, high, wide] of [
    [0, 4, 12, 3],
    [-7, 1, 6, 2.6],
    [7, 2, 8, 2.6],
    [0, -6, 4, 2.6],
  ] as const) {
    for (let z = 2; z < 2 + high; z++) {
      blob(model, [x, y, z + 0.5], [wide, wide, 0.6], z > high ? WAX[2] : WAX[1]);
    }
    candleFlame(model, [x, y, 2 + high], 1.9);
  }
  return model;
}

/** An iron lantern set on the floor, a wisp shut in it. */
function lantern(): VoxelModel {
  const model = new VoxelModel();
  const iron = ["#2f323e", "#565b69"] as const;
  model.box([-7, -7, 0], [6, 6, 1], iron[0]);
  model.box([-6, -6, 2], [5, 5, 2], iron[1]);
  model.box([-5, -5, 3], [4, 4, 17], "#3c6a68");
  for (const x of [-6, 5]) {
    for (const y of [-6, 5]) {
      model.box([x, y, 3], [x, y, 17], iron[1]);
    }
  }
  for (let a = -5; a < 5; a++) {
    for (let b = 0; b < 15; b++) {
      const tone = wisp(a + 0.5, b - 1, 9, 13);
      if (tone !== null) {
        for (const face of [-5, 4]) {
          model.set(a, face, 3 + b, tone);
          model.set(face, a, 3 + b, tone);
        }
      }
    }
  }
  for (let z = 18; z < 23; z++) {
    const reach = 7 - Math.max(0, z - 18) * 1.3;
    model.box(
      [-Math.round(reach), -Math.round(reach), z],
      [Math.round(reach) - 1, Math.round(reach) - 1, z],
      z === 18 ? iron[1] : iron[0],
    );
  }
  for (let turn = 0; turn <= 12; turn++) {
    const angle = (turn * Math.PI) / 12;
    blob(model, [Math.cos(angle) * 4, 0, 23 + Math.sin(angle) * 5], [0.9, 0.9, 0.9], iron[1]);
  }
  return model;
}

/** A tall stand of wrought brass, five flames on it. */
function candelabrum(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [8, 8, 2], BRASS[0], 3);
  blob(model, [0, 0, 3], [5, 5, 1.6], BRASS[1]);
  limb(model, [0, 0, 3], [0, 0, 31], 1.5, 1.3, BRASS[1]);
  for (const z of [11, 21]) {
    blob(model, [0, 0, z], [2.6, 2.6, 2], BRASS[2]);
  }
  const arms: readonly Vector[] = [
    [0, 0, 33],
    [-9, 0, 28],
    [9, 0, 28],
    [0, -9, 28],
    [0, 9, 28],
  ];
  for (const [x, y, z] of arms) {
    if (z < 30) {
      limb(model, [0, 0, 20], [x * 0.8, y * 0.8, 22], 1, 1, BRASS[1]);
      limb(model, [x * 0.8, y * 0.8, 22], [x, y, z - 1], 1, 1, BRASS[1]);
    }
    blob(model, [x, y, z], [3, 3, 1.2], BRASS[2]);
    for (let up = 1; up < 6; up++) {
      blob(model, [x, y, z + up + 0.5], [1.6, 1.6, 0.6], up > 4 ? WAX[2] : WAX[1]);
    }
    candleFlame(model, [x, y, z + 6], 2);
  }
  return model;
}

/** A tall glass on its feet; the sheet that hid it has slipped. */
function mirror(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-9, 7]) {
    model.box([x, -7, 0], [x + 1, 6, 2], WOOD[0]);
    model.box([x, -1, 2], [x + 1, 0, 24], WOOD[1]);
  }
  for (let x = -10; x < 10; x++) {
    for (let z = 4; z < 38; z++) {
      const far = ((x + 0.5) / 9.5) ** 2 + ((z - 20.5) / 17) ** 2;
      if (far > 1) {
        continue;
      }
      const isFrame = far > 0.7;
      const isShine = wrap(x + z, 17) < 3;
      model.box([x, -2, z], [x, 1, z], isFrame ? BRASS[1] : isShine ? "#dff5ea" : "#7fa9a4");
      // The sheet, over the top and down to one side.
      const hem = 21 - x * 1.1 + Math.sin(x * 1.3) * 1.5;
      if (z > hem) {
        const tone = wrap(x, 5) === 0 ? BONE[0] : z > 34 ? BONE[2] : BONE[1];
        model.box([x, -4, z], [x, -3, z], tone);
        model.box([x, 2, z], [x, 3, z], tone);
        if (far > 0.86) {
          model.box([x, -3, z + 1], [x, 2, z + 1], BONE[2]);
        }
      }
    }
  }
  return model;
}

/** The great chandelier, where it fell: one ring on another, its chain beside it. */
function chandelier(): VoxelModel {
  const model = new VoxelModel();
  const ring = (radius: number, z: number, lean: number): void => {
    for (let x = -24; x < 24; x++) {
      for (let y = -24; y < 24; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (Math.abs(far - radius) < 1.9) {
          const up = Math.max(0, Math.round(z + x * lean));
          model.box([x, y, up], [x, y, up + 1], BRASS[1]);
          model.set(x, y, up + 2, BRASS[2]);
        }
      }
    }
  };
  ring(20, 3, 0.1);
  ring(11, 11, 0.1);
  limb(model, [-1, 0, 1], [1, 0, 20], 2.4, 1.8, BRASS[0]);
  blob(model, [0, 0, 8], [4, 4, 4], BRASS[1]);
  blob(model, [1, 0, 21], [3, 3, 2.4], BRASS[2]);
  for (let arm = 0; arm < 8; arm++) {
    const angle = ((arm + 0.5) * Math.PI) / 4;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 3, v * 3, 9], [u * 11, v * 11, 12 + u], 1, 1, BRASS[0]);
    limb(model, [u * 11, v * 11, 11 + u], [u * 20, v * 20, 5 + u * 2], 0.9, 0.9, BRASS[0]);
    const foot = 6 + u * 2;
    // Some candles held on, and two of them still burn.
    if (arm % 3 !== 1) {
      for (let up = 0; up < 5; up++) {
        blob(model, [u * 20, v * 20, foot + up + 0.5], [1.7, 1.7, 0.6], WAX[1]);
      }
      if (arm % 2 === 0) {
        candleFlame(model, [u * 20, v * 20, foot + 5], 1.8);
      }
    }
    blob(model, [u * 15, v * 15, 2], [1.4, 1.4, 2], "#bfe6da");
  }
  for (let link = 0; link < 7; link++) {
    const [x, y] = [3 + link * 2.6, -2 - Math.sin(link * 0.8) * 4];
    blob(model, [x, y, 19 - link * 2.2], [1.5, 1.5, 1.2], BRASS[0]);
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
  id: `arene-spectre-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const FLAGS = ([0, 1] as const).map((tone) =>
  ["entiere", "fendue", "ebrechee"].map((state, wear) =>
    own(`dalle-${state}-${tone}`, "Dalle", 0, () => flag(tone, wear)),
  ),
);

/** Black and white once, a flag out of six worn. */
function flagAt(x: number, y: number): Prop {
  const pick = grain(x, y, 12);
  const wear = pick > 0.92 ? 2 : pick > 0.83 ? 1 : 0;
  const prop = FLAGS[(x + y) % 2]?.[wear];
  if (prop === undefined) {
    throw new Error(`Pas de dalle en ${x}, ${y}`);
  }
  return prop;
}

/**
 * A haunted hall cut lengthwise by two rows of torn curtains, one way through in each: one picks one
 * of three naves at the start, and can hardly change its mind. A Ghost walks through the cloth, and
 * comes out where no one looks.
 */
export const sheet: MapSheet = {
  id: "arene-spectre",
  isShipped: true,
  name: "Arène Spectre",
  region: "Lieux communs",
  place: "Les Arènes de type Spectre de toutes les régions.",
  intent:
    "Une vieille salle hantée, coupée dans sa longueur par deux rangées de rideaux en lambeaux percées d'un seul passage chacune. On choisit une des trois nefs au départ et on n'en change presque plus ; un Spectre, lui, traverse le tissu et sort où personne ne regarde.",
  cast: [
    ["pikachu", 7, 5, 0, "south"],
    ["haunter", 3, 5, 0, "south"],
    ["bulbasaur", 11, 4, 0, "south"],
    ["gengar", 5, 9, 1, "north"],
    ["misdreavus", 11, 9, 1, "north"],
    ["dusclops", 8, 10, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "cave-rock", halves: 2 }),
    grounds: Array.from({ length: HEIGHT }, () => "V".repeat(WIDTH)),
    heights: Array.from({ length: HEIGHT }, () => "2".repeat(WIDTH)),
    objects: [
      "..............",
      "l............l",
      "..............",
      ".....b....s...",
      ".m............",
      "....c....d..f.",
      ".........c....",
      "..s.d....d..n.",
      ".o..c.a..c.t..",
      "....d.........",
      ".f..c....d....",
      "............p.",
      "...t....b.....",
      "..............",
      "l............l",
      "..............",
    ],
    legend: {
      a: { prop: own("lustre", "Lustre tombé", 0.5, chandelier, [2, 2]) },
      c: { prop: own("rideau", "Rideau en lambeaux", 1, () => curtain(0)), turns: 1 },
      d: { prop: own("rideau-troue", "Rideau troué", 1, () => curtain(1)), turns: 1 },
      l: { prop: own("chandelier", "Chandelier", 1.5, candelabrum) },
      b: { prop: own("bougies", "Bougies fondues", 0.5, candles) },
      f: { prop: own("lanterne", "Lanterne au feu follet", 0.5, lantern) },
      s: { prop: own("stele", "Stèle", 1, stele) },
      t: { prop: own("stele", "Stèle", 1, stele), turns: 2 },
      n: { prop: own("stele-brisee", "Stèle brisée", 0.5, brokenStele) },
      o: { prop: own("stele-brisee", "Stèle brisée", 0.5, brokenStele), turns: 2 },
      m: { prop: own("miroir", "Miroir voilé", 1.5, mirror) },
      p: { prop: own("miroir", "Miroir voilé", 1.5, mirror), turns: 2 },
    },
    // Laid as scenery: the objects stand on these flags, and the game paints its colours over them.
    scenery: rectangle(0, 0, WIDTH, HEIGHT).map(({ x, y }) => ({ x, y, prop: flagAt(x, y) })),
    walls: roomWalls("arene-spectre", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 7)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 23)],
      "y-max": ["orgue", "Grand orgue", organWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
