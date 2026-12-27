/** An underground hideout: steel floor, armoured walls and the machines that hum along them. */
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { blob, grain } from "./kit.js";
import { WallSheet } from "./sheet.js";

const CELL = 24;
/** Across the wall of screens, then away from it. */
export const HIDEOUT_CELLS = [12, 12] as const;
const SIDE = HIDEOUT_CELLS[0] * CELL;
const HALF = SIDE / 2;
const WALL_HEIGHT = 62;
export const HIDEOUT_THICK = 7;
/** The striped rim a sunk wall leaves above the floor. */
export const HIDEOUT_CAP = 4;

const STEEL = "#5a5570";
const STEEL_DARK = "#3e3a52";
const STEEL_LIGHT = "#7d7896";
const NIGHT = "#262338";
const YELLOW = "#f0b83c";
const YELLOW_LIGHT = "#ffd97a";
const RED = "#e0484e";
const GREEN = "#7dffb0";
const VIOLET = "#a56be0";
const GREY = "#aeb2bd";
const GREY_DARK = "#7e8390";

/** Its dark half stays clear of the night around the map: the rim must read as one line. */
const stripe = (along: number, up: number): VoxelColor =>
  (((along + up) % 16) + 16) % 16 < 8 ? YELLOW : "#6a6380";

/** Riveted plates between ribs, a light tube on top, warning stripes for a rim. */
function plateWall(corners: number): VoxelModel {
  const model = new VoxelModel();
  for (let x = -HALF - corners; x < HALF + corners; x++) {
    const beat = (((x + HALF) % 36) + 36) % 36;
    for (let z = 0; z < WALL_HEIGHT; z++) {
      let color: VoxelColor = STEEL;
      if (z >= WALL_HEIGHT - HIDEOUT_CAP) {
        color = stripe(x, z);
      } else if (z < 5) {
        color = NIGHT;
      } else if (beat < 3) {
        color = beat === 0 ? STEEL_DARK : STEEL_LIGHT;
      } else if (z === 30 || z === 5) {
        color = STEEL_DARK;
      } else if ((beat === 6 || beat === 33) && (z === 9 || z === 27 || z === 34 || z === 51)) {
        color = STEEL_LIGHT;
      } else if (z > WALL_HEIGHT - 8) {
        color = STEEL_DARK;
      } else if (z < 30) {
        color = "#514c67";
      }
      model.box([x, 0, z], [x, HIDEOUT_THICK - 1, z], color);
    }
  }
  const sheet = new WallSheet(model, 0);
  sheet.rect(-HALF, WALL_HEIGHT - 7, SIDE, 2, (a) => (a % 36 < 28 ? "#fff2c4" : STEEL_DARK), 2);
  return model;
}

function pipes(sheet: WallSheet, from: number, width: number, z: number): void {
  for (const [row, tone] of (["#c2683c", GREY] as const).entries()) {
    sheet.rect(
      from,
      z - row * 5,
      width,
      3,
      (a, b) => (a % 30 < 3 ? GREY_DARK : b === 2 ? "#ffffff" : tone),
      3,
    );
  }
}

/** Racks of blinking drawers. */
function servers(sheet: WallSheet, u: number, count: number): void {
  for (let rack = 0; rack < count; rack++) {
    const left = u + rack * 19;
    sheet.rect(left, 0, 18, 44, NIGHT, 8);
    sheet.rect(left, 43, 18, 1, STEEL_LIGHT, 8);
    sheet.rect(
      left + 2,
      4,
      14,
      36,
      (a, b) => {
        if (b % 6 === 5) {
          return NIGHT;
        }
        const drawer = Math.floor(b / 6);
        const isLamp = b % 6 === 2 && a > 1 && a < 12 && a % 2 === 0;
        const luck = grain(a, drawer, rack + 3);
        return isLamp
          ? luck > 0.75
            ? RED
            : luck > 0.45
              ? GREEN
              : luck > 0.25
                ? YELLOW_LIGHT
                : "#37334c"
          : "#4a4562";
      },
      9,
    );
  }
}

/** A tube of glowing liquid, set in the wall so that it goes down with it. */
function tube(sheet: WallSheet, u: number, tone: VoxelColor, light: VoxelColor): void {
  sheet.rect(u, 0, 26, 9, GREY_DARK, 9);
  sheet.rect(u, 8, 26, 2, GREY, 9);
  sheet.rect(u, 46, 26, 6, GREY_DARK, 9);
  sheet.rect(u, 46, 26, 1, GREY, 9);
  sheet.rect(
    u + 2,
    10,
    22,
    36,
    (a, b) => {
      const isEdge = a < 2 || a > 19;
      const isShine = a === 4 || a === 5;
      const isBubble =
        (Math.abs(a - 13) < 2 && b % 13 === 4) || (Math.abs(a - 9) < 1 && b % 11 === 8);
      return isEdge ? STEEL_LIGHT : isShine || isBubble || b > 33 ? light : tone;
    },
    8,
  );
  sheet.rect(u + 4, 2, 4, 3, GREEN, 10);
  sheet.rect(u + 10, 2, 4, 3, RED, 10);
}

/** The wall of screens: a radar, a map with its targets and the racks around. */
export function screenWall(): VoxelModel {
  const model = plateWall(HIDEOUT_THICK);
  const sheet = new WallSheet(model, 0);
  sheet.rect(-50, 20, 100, 34, NIGHT, 3);
  sheet.rect(
    -47,
    23,
    34,
    28,
    (a, b) => {
      const [x, y] = [a - 16.5, b - 13.5];
      const far = Math.hypot(x, y);
      const isBeam = x > 0 && y > 0 && Math.abs(x - y) < 1.5 && far < 13;
      const isBlip = (a === 9 || a === 10) && (b === 18 || b === 19);
      const isRing = Math.abs(far - 12.5) < 0.7 || Math.abs(far - 7) < 0.7 || far < 1.2;
      return isBlip ? RED : isBeam || isRing ? GREEN : "#17503f";
    },
    4,
  );
  sheet.rect(
    -10,
    23,
    57,
    28,
    (a, b) => {
      const coast = Math.sin(a * 0.16 + 2) * 5 + Math.sin(a * 0.37) * 2.5;
      const isLand = Math.abs(b - 14 - coast * 0.6) < 7.5;
      const isTarget = [
        [12, 16],
        [30, 10],
        [46, 17],
      ].some(([x = 0, y = 0]) => Math.abs(Math.hypot(a - x, b - y) - 2.6) < 0.7);
      return isTarget ? YELLOW_LIGHT : isLand ? "#a03a5e" : b % 5 === 0 ? "#4b2450" : "#3b1c44";
    },
    4,
  );
  servers(sheet, -128, 3);
  servers(sheet, 70, 3);
  pipes(sheet, -HALF, 90, 53);
  return model;
}

/** The way in: two armoured leaves under a beacon. */
export function vaultWall(): VoxelModel {
  const model = plateWall(0);
  const sheet = new WallSheet(model, 0);
  sheet.rect(-32, 0, 64, 52, stripe, 3);
  sheet.rect(
    -26,
    0,
    52,
    46,
    (a, b) => {
      const isSeam = Math.abs(a - 25.5) < 1;
      const isRib = b % 15 < 3;
      return isSeam ? NIGHT : isRib ? GREY : a % 13 === 0 ? GREY_DARK : "#959aa7";
    },
    4,
  );
  sheet.rect(-6, 17, 12, 12, NIGHT, 6);
  sheet.rect(-4, 19, 8, 8, (a, b) => (Math.hypot(a - 3.5, b - 3.5) < 3.6 ? RED : null), 7);
  sheet.rect(-5, 52, 10, 6, RED, 5);
  sheet.rect(-3, 56, 3, 1, "#ffb0a0", 5);
  // The keypad.
  sheet.rect(38, 20, 10, 14, GREY, 3);
  sheet.rect(40, 29, 6, 3, GREEN, 4);
  sheet.rect(40, 22, 6, 6, (a, b) => (a % 2 === 0 && b % 2 === 0 ? NIGHT : null), 4);
  for (const u of [-128, -88, 64, 104]) {
    sheet.rect(u, 34, 24, 14, NIGHT, 1);
    sheet.rect(u + 1, 35, 22, 12, (_, b) => (b % 3 === 0 ? STEEL_LIGHT : "#37334c"), 1);
  }
  pipes(sheet, -HALF, 100, 17);
  pipes(sheet, 60, 84, 17);
  return model;
}

/** Tubes of glowing liquid in a row. */
export function tubeWall(): VoxelModel {
  const model = plateWall(HIDEOUT_THICK);
  const sheet = new WallSheet(model, 0);
  for (const [index, u] of [-112, -76, 50, 86].entries()) {
    sheet.rect(u + 11, 52, 4, 5, "#c2683c", 4);
    if (index % 2 === 0) {
      tube(sheet, u, "#8a4fd0", "#d9b0ff");
    } else {
      tube(sheet, u, "#2fae78", "#a8ffd0");
    }
  }
  sheet.rect(-36, 12, 72, 34, NIGHT, 5);
  sheet.rect(-36, 45, 72, 1, STEEL_LIGHT, 5);
  sheet.rect(
    -33,
    26,
    66,
    17,
    (a, b) => {
      const wave = 8 + Math.sin(a * 0.42) * 4 + Math.sin(a * 0.17) * 2;
      return Math.abs(b - wave) < 1.2 ? GREEN : a % 11 === 0 || b % 6 === 0 ? "#1f6a52" : "#17503f";
    },
    6,
  );
  sheet.rect(
    -33,
    14,
    66,
    9,
    (a, b) =>
      a % 6 < 3 && b % 4 < 2
        ? (([RED, YELLOW, GREEN, GREY] as const)[(Math.floor(a / 6) + Math.floor(b / 4)) % 4] ??
          GREY)
        : "#4a4562",
    7,
  );
  return model;
}

/** Lockers and a board of plans. */
export function lockerWall(): VoxelModel {
  const model = plateWall(0);
  const sheet = new WallSheet(model, 0);
  for (let locker = 0; locker < 5; locker++) {
    const u = -124 + locker * 17;
    sheet.rect(u, 0, 16, 45, locker % 2 === 0 ? "#6d4a86" : "#5d3f75", 7);
    sheet.rect(u + 1, 44, 14, 1, "#9a72b5", 7);
    sheet.rect(u + 4, 34, 8, 6, (_, b) => (b % 2 === 0 ? NIGHT : null), 7);
    sheet.rect(u + 12, 20, 2, 5, YELLOW, 8);
  }
  sheet.rect(-14, 18, 66, 34, "#8a5636", 2);
  sheet.rect(-12, 20, 62, 30, "#c99a62", 2);
  for (const [u, z, tone] of [
    [-9, 34, "#fff7e6"],
    [8, 36, "#a9d6f0"],
    [27, 33, "#fff7e6"],
    [-6, 22, "#ffd97a"],
    [14, 22, "#fff7e6"],
    [33, 21, "#f0b0b8"],
  ] as const) {
    sheet.rect(u, z, 14, 11, (_, b) => (b === 4 || b === 7 ? "#8d8798" : tone), 3);
    sheet.rect(u + 6, z + 10, 2, 2, RED, 4);
  }
  sheet.rect(6, 30, 24, 1, RED, 4);
  sheet.rect(68, 0, 46, 30, "#7e8390", 9);
  sheet.rect(68, 28, 46, 2, GREY, 9);
  sheet.rect(72, 4, 38, 20, (a, b) => (b % 4 === 0 || a % 19 === 0 ? NIGHT : STEEL_LIGHT), 9);
  pipes(sheet, 58, 86, 48);
  return model;
}

/** Pale steel plates: the coloured cells of a turn must read on them. */
export function hideoutFloor(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -HALF; x < HALF; x++) {
    for (let y = -HALF; y < HALF; y++) {
      const [cellX, cellY] = [Math.floor(x / CELL), Math.floor(y / CELL)];
      const isLight = (cellX + cellY) % 2 === 0;
      const edge = Math.min(x + HALF, HALF - 1 - x, y + HALF, HALF - 1 - y);
      const [inX, inY] = [x - cellX * CELL, y - cellY * CELL];
      const isRivet = (inX === 3 || inX === 20) && (inY === 3 || inY === 20);
      let color: VoxelColor = isLight ? "#c3c1c6" : "#b4b1b9";
      if (isRivet) {
        color = "#98949f";
      }
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far < 66 && far > 58) {
        color =
          (Math.floor((Math.atan2(y, x) * 24) / Math.PI) + 48) % 4 < 2 ? "#d8aa45" : "#6b6675";
      } else if (far < 58) {
        color = isRivet ? "#a59f9f" : isLight ? "#d3cdca" : "#c6bfbd";
      }
      if (edge < 7) {
        color = edge > 4 ? "#8d8896" : stripe(x + y, 0) === YELLOW ? "#c79a3c" : "#55506a";
      }
      model.set(x, y, 0, color);
    }
  }
  return model;
}

/** Two cells of desk, its screens turned to who sits there. */
export function controlDesk(): VoxelModel {
  const model = new VoxelModel();
  model.box([-23, -6, 0], [22, 8, 8], STEEL_DARK);
  model.box([-23, -9, 8], [22, 8, 10], GREY);
  model.box([-23, -9, 10], [22, 8, 10], "#c9ccd4");
  for (const x of [-20, 2]) {
    model.box([x, 3, 11], [x + 17, 6, 19], NIGHT);
    const sheet = new WallSheet(model, 3);
    sheet.rect(x + 2, 13, 14, 5, (a, b) => (b % 2 === 0 && a < 11 ? GREEN : "#17503f"), 0);
  }
  for (let x = -18; x < 18; x += 2) {
    model.box([x, -7, 11], [x, -3, 11], x % 6 === 0 ? RED : "#6b6675");
  }
  return model;
}

/** Crates under a net, one cell. */
export function hideoutCrates(): VoxelModel {
  const model = new VoxelModel();
  const crate = (x: number, y: number, z: number, size: number, tone: VoxelColor): void => {
    model.box([x, y, z], [x + size, y + size, z + size], tone);
    for (const at of [0, size]) {
      model.box([x, y, z + at], [x + size, y + size, z + at], "#4a3a5a");
      model.box([x + at, y, z], [x + at, y, z + size], "#4a3a5a");
      model.box([x + at, y + size, z], [x + at, y + size, z + size], "#4a3a5a");
    }
    model.box([x + 1, y + 1, z + size], [x + size - 1, y + size - 1, z + size], "#c79ae0");
  };
  crate(-11, -4, 0, 13, VIOLET);
  crate(3, -10, 0, 8, "#d9853f");
  crate(-8, -1, 14, 8, "#8a4fc0");
  return model;
}

/** Two drums, one leaking light. */
export function drums(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, tone, top] of [
    [-5, 3, "#3f9f72", "#8ff0b8"],
    [5, -4, "#d9853f", "#ffd97a"],
  ] as const) {
    for (let z = 0; z < 17; z++) {
      blob(
        model,
        [x, y, z + 0.5],
        [5.5, 5.5, 0.6],
        z % 6 === 5 ? NIGHT : z === 16 ? top : z > 7 && z < 11 ? YELLOW_LIGHT : tone,
      );
    }
  }
  return model;
}
