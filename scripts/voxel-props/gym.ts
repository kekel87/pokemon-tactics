/** A water arena: a pale floor cut by two pools, stands along both sides, glass at one end. */
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { blob, grain } from "./kit.js";
import { WallSheet } from "./sheet.js";

const CELL = 24;
/** Along the stands, then from one stand to the other. */
export const GYM_CELLS = [14, 12] as const;
const [LONG, WIDE] = [GYM_CELLS[0] * CELL, GYM_CELLS[1] * CELL];
const WALL_HEIGHT = 66;
/** The stands go this deep behind the edge of the floor. */
export const STAND_DEPTH = 42;
export const GYM_CAP = 4;

const WHITE = "#f8f6ef";
const PALE = "#dfe9ee";
const BLUE = "#3f86c4";
const BLUE_DARK = "#2b5f97";
const BLUE_LIGHT = "#8cc9ee";
const CORAL = "#ef7d5a";
const SAND = "#f0dcae";
const INK = "#35405a";
const DAYLIGHT = ["#a9e0f5", "#e8f9ff", "#7fc4e4"] as const;

/** Cells of water: the floor leaves a hole over them. `x` goes from stand to stand. */
export function isPool(x: number, y: number): boolean {
  const isAcross = x >= 3 && x <= 8;
  return isAcross && (y === 2 || y === 3 || y === 10 || y === 11);
}

const wave = (across: number, up: number, middle: number): boolean =>
  Math.abs(up - middle - Math.sin(across * 0.35) * 2) < 1.4;

/** One seated person, 9 voxels wide. */
function spectator(model: VoxelModel, x: number, y: number, z: number, seed: number): void {
  const shirts: readonly VoxelColor[] = ["#e2504a", "#f2c14e", "#5fb6e8", "#7ccf7a", "#b48be0"];
  const hairs: readonly VoxelColor[] = ["#5a3a2a", "#2f2c3a", "#c98a3c", "#a4482f", "#e0c070"];
  const skins: readonly VoxelColor[] = ["#f6cfa8", "#d99f6f", "#8f5d3d"];
  const pick = (list: readonly VoxelColor[], salt: number): VoxelColor =>
    list[Math.floor(grain(seed, salt, 5) * list.length)] ?? WHITE;
  const shirt = pick(shirts, 1);
  const skin = pick(skins, 3);
  model.box([x - 4, y - 2, z], [x + 3, y + 2, z + 7], shirt);
  model.box([x - 4, y - 5, z], [x + 3, y - 3, z + 2], INK);
  blob(model, [x, y, z + 12], [4.4, 4, 4.6], pick(hairs, 2));
  model.box([x - 3, y - 4, z + 9], [x + 2, y - 3, z + 13], skin);
  model.box([x - 2, y - 4, z + 11], [x - 2, y - 4, z + 11], INK);
  model.box([x + 1, y - 4, z + 11], [x + 1, y - 4, z + 11], INK);
  if (grain(seed, 7, 1) > 0.7) {
    // Arms up.
    model.box([x - 6, y - 1, z + 5], [x - 5, y, z + 15], shirt);
    model.box([x + 4, y - 1, z + 5], [x + 5, y, z + 15], shirt);
  }
}

/** Three rows of seats behind a painted parapet, and the wall behind them. */
export function stand(seed: number): VoxelModel {
  const model = new VoxelModel();
  const half = LONG / 2;
  const [from, to] = [-half - 7, half + 6];
  const sheet = new WallSheet(model, 0);
  sheet.rect(-half, 0, LONG, 15, (a, b) => {
    if (b > 12) {
      return CORAL;
    }
    return b < 2 ? BLUE_DARK : wave(a, b, 7) ? WHITE : wave(a, b, 4) ? BLUE_LIGHT : BLUE;
  });
  model.box([-half, 1, 0], [half - 1, 3, 14], BLUE_DARK);
  for (const [row, top] of [12, 22, 32].entries()) {
    const y = 4 + row * 12;
    model.box([-half, y, 0], [half - 1, y + 11, top - 1], PALE);
    model.box([-half, y, top - 1], [half - 1, y + 11, top - 1], row === 1 ? "#bcd7e6" : "#cfe1ea");
    for (let slot = 0; slot < LONG / 14 - 1; slot++) {
      const x = -half + 14 + slot * 14 + (row % 2) * 5;
      // Two stairways, left empty.
      const isStair = Math.abs(Math.abs(x) - half / 2) < 9;
      if (isStair) {
        model.box([x - 5, y, top], [x + 4, y + 5, top + 3], WHITE);
        continue;
      }
      model.box([x - 5, y + 7, top], [x + 4, y + 10, top + 3], BLUE);
      model.box([x - 5, y + 10, top], [x + 4, y + 11, top + 8], BLUE_DARK);
      if (grain(slot, row, seed) > 0.32) {
        spectator(model, x, y + 7, top + 3, seed * 100 + row * 40 + slot);
      }
    }
  }
  for (let x = from; x <= to; x++) {
    for (let z = 0; z < WALL_HEIGHT; z++) {
      const beat = (((x + half) % 56) + 56) % 56;
      const isGlass = z > 48 && z < 60 && beat > 5 && beat < 51;
      const color: VoxelColor =
        z >= WALL_HEIGHT - GYM_CAP
          ? z === WALL_HEIGHT - 1
            ? BLUE_LIGHT
            : BLUE
          : isGlass
            ? (beat + 60 - z) % 19 > 13
              ? DAYLIGHT[1]
              : DAYLIGHT[0]
            : beat < 3
              ? PALE
              : WHITE;
      model.box([x, 40, z], [x, STAND_DEPTH - 1, z], color);
    }
  }
  return model;
}

function endWall(): VoxelModel {
  const model = new VoxelModel();
  const half = WIDE / 2;
  // On past the floor, to meet the walls behind the stands.
  for (let x = -half - STAND_DEPTH; x < half + STAND_DEPTH; x++) {
    for (let z = 0; z < WALL_HEIGHT; z++) {
      const color: VoxelColor =
        z >= WALL_HEIGHT - GYM_CAP
          ? z === WALL_HEIGHT - 1
            ? BLUE_LIGHT
            : BLUE
          : z < 3
            ? BLUE_DARK
            : z < 15
              ? wave(x + half, z, 8)
                ? WHITE
                : BLUE
              : z === 15
                ? CORAL
                : WHITE;
      model.box([x, 0, z], [x, 6, z], color);
    }
  }
  return model;
}

/** The way in, between two tall windows on the sea. */
export function glassWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-30, 0, 60, 50, BLUE_DARK, 3);
  sheet.rect(
    -26,
    0,
    52,
    45,
    (a, b) => {
      const isRail = a < 2 || a > 49 || Math.abs(a - 25.5) < 2 || b > 42;
      return isRail ? WHITE : ((a % 26) + 45 - b) % 23 > 16 ? DAYLIGHT[1] : DAYLIGHT[0];
    },
    3,
  );
  dropSign(sheet, 0, 51);
  for (const u of [-132, -86, 44, 90]) {
    sheet.window(u, 20, 40, 34, BLUE, DAYLIGHT);
  }
  return model;
}

/** A drop of water on a white disc. */
function dropSign(sheet: WallSheet, u: number, z: number): void {
  sheet.rect(
    u - 9,
    z - 9,
    18,
    18,
    (a, b) => {
      const [x, y] = [a - 8.5, b - 8.5];
      if (Math.hypot(x, y) > 9) {
        return null;
      }
      const isDrop = y < 0 ? Math.hypot(x, y + 1.2) < 4.6 : Math.abs(x) < 4.6 - y * 0.75;
      return Math.hypot(x, y) > 7.6 ? BLUE_DARK : isDrop ? BLUE : WHITE;
    },
    6,
  );
}

/** Behind the champion: a fall of water between two banners and the scores. */
export function fallWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-42, 0, 84, 56, "#8fa3b5", 4);
  sheet.rect(-42, 52, 84, 4, "#b9c7d2", 8);
  sheet.rect(
    -36,
    0,
    72,
    52,
    (a, b) => {
      const strand = grain(a >> 1, 3, 1);
      const isFoam = b < 6 - Math.abs(((a * 0.7) % 6) - 3) + 2;
      const isStreak = (b + Math.floor(strand * 40)) % 22 < 9;
      return isFoam ? "#ffffff" : isStreak ? "#d5f3ff" : strand > 0.5 ? BLUE_LIGHT : "#66b4e2";
    },
    5,
  );
  for (const u of [-74, 52]) {
    sheet.rect(u, 16, 22, 42, (a, b) => (b < 8 && Math.abs(a - 10.5) > b * 1.4 ? null : CORAL), 2);
    sheet.rect(u, 56, 22, 3, SAND, 4);
    dropSign(sheet, u + 11, 41);
  }
  sheet.rect(-134, 22, 48, 30, INK, 3);
  for (const [row, tone] of [BLUE_LIGHT, CORAL].entries()) {
    for (let ball = 0; ball < 6; ball++) {
      sheet.rect(-130 + ball * 7, 39 - row * 12, 5, 5, ball < 5 - row ? tone : "#59647c", 4);
    }
  }
  sheet.window(92, 22, 38, 30, BLUE, DAYLIGHT);
  return model;
}

/** Tiles of half a cell around the pools; a sand-coloured field with its lines in the middle. */
export function gymFloor(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -LONG / 2; x < LONG / 2; x++) {
    for (let y = -WIDE / 2; y < WIDE / 2; y++) {
      const [gridY, gridX] = [(LONG / 2 - 1 - x) / CELL, (WIDE / 2 - 1 - y) / CELL];
      const [cellX, cellY] = [Math.floor(gridX), Math.floor(gridY)];
      if (isPool(cellX, cellY)) {
        continue;
      }
      const isLight = (cellX + cellY) % 2 === 0;
      let color: VoxelColor = isLight ? "#f4f1e6" : "#e4e6e2";
      const isField = cellY >= 4 && cellY <= 9 && cellX >= 2 && cellX <= 9;
      if (isField) {
        color = isLight ? "#f3dfb4" : "#ead2a2";
        const [left, right] = [-6 * CELL + 2 * CELL, 6 * CELL - 2 * CELL];
        const isLine =
          y < left + 2 ||
          y >= right - 2 ||
          Math.abs(x + 0.5) > 3 * CELL - 2 ||
          Math.abs(y + 0.5) < 1;
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (isLine || (far > 33 && far < 36)) {
          color = "#ffffff";
        } else if (far <= 33) {
          color = isLight ? "#f0a88c" : "#e89c80";
        }
        if (far < 10) {
          color = far > 7 ? "#ffffff" : BLUE;
        }
      } else {
        const isCurb = [
          [2, 0],
          [-2, 0],
          [0, 2],
          [0, -2],
        ].some(([dx = 0, dy = 0]) =>
          isPool(
            Math.floor((WIDE / 2 - 1 - (y + dy)) / CELL),
            Math.floor((LONG / 2 - 1 - (x + dx)) / CELL),
          ),
        );
        if (isCurb) {
          color = (x + y) % 8 < 4 ? CORAL : "#ffffff";
        }
      }
      model.set(x, y, 0, color);
    }
  }
  return model;
}

/** The rim between the floor and the stands. */
export const GYM_BASE = ["#c4d3dc", "#8fa3b5", "#74889c"] as const;

/** A starting block at the end of a pool. */
export function divingBlock(): VoxelModel {
  const model = new VoxelModel();
  model.box([-7, -5, 0], [6, 6, 9], WHITE);
  model.box([-7, -7, 10], [6, 6, 11], BLUE);
  model.box([-7, 5, 0], [6, 8, 4], "#c7ccd0");
  new WallSheet(model, -5).rect(-3, 3, 6, 4, CORAL, 1);
  return model;
}

/** A buoy ring on its post. */
export function lifebuoy(): VoxelModel {
  const model = new VoxelModel();
  model.box([-1, 0, 0], [0, 1, 20], "#c7ccd0");
  model.box([-5, -4, 0], [4, 5, 1], INK);
  for (let x = -8; x < 8; x++) {
    for (let z = 6; z < 22; z++) {
      const far = Math.hypot(x + 0.5, z - 13.5);
      if (far < 8 && far > 4) {
        const isWhite = Math.floor((Math.atan2(z - 13.5, x + 0.5) * 4) / Math.PI + 8.5) % 2 === 0;
        model.box([x, -4, z], [x, -1, z], isWhite ? WHITE : "#e8573f");
      }
    }
  }
  return model;
}
