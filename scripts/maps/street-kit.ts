/**
 * Rows of fronts along the sides of a town map (`walls`), at the size of their people: a door is as
 * tall as a trainer. Three cells deep, plain behind: a row goes down before one could walk around it.
 */
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { homeGlass, litGlass } from "../voxel-parts.js";
import { foliage, grain, limb, type Prop, shade } from "../voxel-props/kit.js";
import { WallSheet } from "../voxel-props/sheet.js";
import type { MapDrawing, PlacedObject } from "./map-kit.js";

const CELL = 24;
/** The wall, set back from the street so that eaves and steps stay on the front's own cell. */
export const FRONT = -6;
/** The middle of a building: `deepen` mirrors its front half behind it. */
export const BACK = 23;
const EAVE = -12;

export type Tones = readonly [dark: VoxelColor, base: VoxelColor, light: VoxelColor];
const GLASS = ["#7cc0e4", "#d3f0fc", "#5c9fc9"] as const;
const WARM_GLASS = litGlass(["#ffd88a", "#fff2c4", "#e8a94f"] as const);
/** Of the shops and of the Centre, always lit. */
const SHOP_GLASS = litGlass(GLASS);
const STONE = ["#7d828c", "#9399a2", "#b0b5ba"] as const;
const [LANTERN] = litGlass(["#ffe08a"] as const);
const WHITE = "#fff7e6";

export const RED_TILES: Tones = ["#a8363a", "#d6504a", "#f07f63"];
export const BLUE_TILES: Tones = ["#35588f", "#4f83bb", "#86b6df"];
export const GREEN_TILES: Tones = ["#33704f", "#4c9a68", "#86c98a"];
export const OCHRE_TILES: Tones = ["#a8652a", "#d98d3f", "#f4bd6c"];

export interface Cottage {
  readonly roof: Tones;
  readonly plaster: readonly [VoxelColor, VoxelColor];
  readonly beam?: VoxelColor;
  readonly storeys?: 1 | 2;
  /** In voxels from the left edge. */
  readonly door: number;
  readonly doorColor: VoxelColor;
  readonly windows: readonly number[];
  readonly shutters?: VoxelColor;
  readonly dormer?: number;
  readonly chimney?: number;
  readonly isLit?: boolean;
}

/** Gives a building its other half, the mirror of what is drawn so far: a depth of three cells. */
export function deepen(model: VoxelModel, left: number, cells: number): void {
  for (const [x, y, z] of model.positions()) {
    const color = model.colorAt(x, y, z);
    if (x >= left && x < left + cells * CELL && color !== undefined) {
      model.set(x, 2 * BACK + 1 - y, z, color);
    }
  }
}

type Glass = readonly [VoxelColor, VoxelColor, VoxelColor];

/** Two windows on the end wall at `x`, set in the wall so that a neighbour can touch it. */
function sideWindows(model: VoxelModel, x: number, sill: number, tall: number, glass: Glass): void {
  for (const middle of [BACK - 13, BACK + 14]) {
    const panes = homeGlass(glass, x, middle, sill);
    for (let y = middle - 8; y < middle + 8; y++) {
      for (let z = sill; z < sill + tall; z++) {
        const [a, b] = [y - middle + 8, z - sill];
        const isFrame =
          a < 2 || a > 13 || b < 2 || b > tall - 3 || a === 7 || a === 8 || b === tall >> 1;
        model.set(x, y, z, isFrame ? WHITE : panes[b > tall * 0.7 ? 1 : 0]);
      }
    }
  }
}

/** The end wall of a house at `x`: posts, rails and plaster up to the roof, two windows on each floor. */
function gable(
  model: VoxelModel,
  x: number,
  wallTop: number,
  { plaster, beam = "#8a5636", storeys = 1 }: Cottage,
  glass: Glass,
): void {
  const last = 2 * BACK + 1 - FRONT;
  for (let y = FRONT; y <= last; y++) {
    const isMiddle = Math.abs(y - BACK - 0.5) < 2;
    for (let z = 9; model.has(x, y, z); z++) {
      const isPost = y < FRONT + 4 || y > last - 4 || isMiddle;
      const isRail = z < 11 || Math.abs(z - wallTop + 1) < 2 || (storeys === 2 && z > 41 && z < 45);
      if (z <= wallTop || model.colorAt(x, y, z) === plaster[1]) {
        model.set(x, y, z, isPost || isRail ? beam : plaster[z > wallTop ? 1 : 0]);
      }
    }
  }
  for (const sill of storeys === 1 ? [18] : [18, 51]) {
    sideWindows(model, x, sill, 17, glass);
  }
}

/** Tiles in rows on a slope that rises towards the back. */
function slope(
  model: VoxelModel,
  [from, to]: readonly [number, number],
  bottom: number,
  rise: number,
  [dark, base, light]: Tones,
): void {
  for (let y = EAVE; y <= BACK; y++) {
    const at = (depth: number): number =>
      bottom + Math.round(rise * ((depth - EAVE) / (BACK - EAVE)) ** 0.92);
    const top = at(y);
    for (let x = from; x <= to; x++) {
      for (let z = Math.max(bottom - 2, at(y - 1) - 3); z <= top; z++) {
        const row = Math.floor((z - bottom + 60) / 6);
        const inRow = (z - bottom + 60) % 6;
        const tile = (((x + (row % 2) * 4) % 8) + 8) % 8;
        const isRim = x < from + 2 || x > to - 2;
        model.set(
          x,
          y,
          z,
          isRim ? light : inRow === 0 || tile === 0 ? dark : inRow === 5 ? light : base,
        );
      }
    }
  }
  model.box([from, BACK - 3, bottom + rise - 1], [to, BACK, bottom + rise + 2], dark);
}

export function cottage(model: VoxelModel, left: number, cells: number, look: Cottage): void {
  const { roof, plaster, beam = "#8a5636", storeys = 1, isLit = false } = look;
  const [from, to] = [left + 4, left + cells * CELL - 5];
  const wallTop = storeys === 1 ? 43 : 76;
  const rise = storeys === 1 ? 44 : 38;
  const glass = isLit ? WARM_GLASS : GLASS;
  for (let x = from; x <= to; x++) {
    for (let z = 0; z <= wallTop; z++) {
      const isPost = x < from + 4 || x > to - 4;
      const isRail = z > wallTop - 3 || z === 9 || z === 10 || (storeys === 2 && z > 41 && z < 45);
      let color = plaster[0];
      if (z < 9) {
        const row = z >> 2;
        color = STONE[grain(Math.floor((x + row * 5) / 9), row, 2) > 0.5 ? 2 : 1];
      } else if (isPost || isRail) {
        color = beam;
      } else if (grain(x >> 2, z >> 1, 8) > 0.93 || z > wallTop - 7) {
        color = plaster[1];
      } else if (storeys === 2 && z > 44) {
        const beat = (x - from) % 24;
        color = Math.abs(beat - 12) < 1.5 ? beam : plaster[0];
      }
      model.box([x, FRONT, z], [x, BACK, z], color);
    }
  }
  // Under the slope, the wall goes on: its ends are seen at the end of a row.
  for (let y = FRONT; y <= BACK; y++) {
    const top = wallTop + Math.round(rise * ((y - EAVE) / (BACK - EAVE)) ** 0.92) - 3;
    model.box([from, y, wallTop], [to, y, Math.max(wallTop, top)], plaster[1]);
  }
  slope(model, [left + 1, left + cells * CELL - 2], wallTop, rise, roof);
  deepen(model, left, cells);
  gable(model, from, wallTop, look, glass);
  gable(model, to, wallTop, look, glass);

  const sheet = new WallSheet(model, FRONT);
  const door = left + look.door;
  sheet.rect(door - 3, 0, 28, 38, beam, 2);
  sheet.rect(door, 0, 22, 35, (a) => (a % 6 === 0 ? "#5a3a2a" : look.doorColor), 2);
  const doorGlass = litGlass(glass);
  sheet.rect(door + 5, 21, 12, 9, doorGlass[0], 2);
  sheet.rect(door + 5, 26, 5, 4, doorGlass[1], 2);
  sheet.rect(door + 18, 15, 2, 3, "#ffd75e", 4);
  model.box([door - 4, FRONT - 6, 0], [door + 25, FRONT - 1, 1], STONE[2]);
  // A lantern beside the door.
  sheet.rect(door + 28, 27, 4, 6, LANTERN, 4);
  sheet.rect(door + 28, 33, 4, 1, "#3b4252", 4);

  const levels = storeys === 1 ? [18] : [18, 51];
  for (const [level, z] of levels.entries()) {
    for (const at of look.windows) {
      const u = left + at;
      sheet.window(u, z, 16, 15, WHITE, homeGlass(glass, u, z, 5));
      if (look.shutters !== undefined) {
        sheet.rect(
          u - 8,
          z - 1,
          5,
          17,
          (_, b) => (b % 3 === 0 ? beam : (look.shutters ?? beam)),
          1,
        );
        sheet.rect(
          u + 19,
          z - 1,
          5,
          17,
          (_, b) => (b % 3 === 0 ? beam : (look.shutters ?? beam)),
          1,
        );
      }
      if (level === levels.length - 1) {
        sheet.rect(u - 2, z - 6, 20, 4, beam, 4);
        sheet.rect(
          u - 2,
          z - 2,
          20,
          3,
          (a, b) =>
            b === 0
              ? "#3f9a45"
              : grain(a, b, at) > 0.45
                ? ((["#ff6b6b", "#ffd75e", "#ffffff"] as const)[(a >> 1) % 3] ?? null)
                : "#58b35a",
          4,
        );
      }
    }
    // Upstairs, one more above the door.
    if (level === 1) {
      sheet.window(door + 3, z, 16, 15, WHITE, homeGlass(glass, door, z, 6));
    }
  }
  if (look.dormer !== undefined) {
    dormer(model, left + look.dormer, wallTop + 6, roof, plaster[0], glass);
  }
  if (look.chimney !== undefined) {
    const u = left + look.chimney;
    const base = wallTop + rise - 12;
    model.chimney([u + 5, BACK - 5, base + 24]);
    for (let z = base; z < base + 24; z++) {
      for (let x = u; x < u + 10; x++) {
        for (let y = BACK - 9; y < BACK - 1; y++) {
          const isJoint = z % 4 === 0 || (x + y + (z >> 2) * 2) % 5 === 0;
          model.set(x, y, z, z > base + 20 ? STONE[2] : isJoint ? "#94503c" : "#b5654a");
        }
      }
    }
  }
}

/** A small window under its own little roof, in the slope. */
function dormer(
  model: VoxelModel,
  u: number,
  z: number,
  roof: Tones,
  plaster: VoxelColor,
  glass: readonly [VoxelColor, VoxelColor, VoxelColor],
): void {
  model.box([u, -8, z], [u + 21, BACK - 4, z + 14], plaster);
  new WallSheet(model, -8).window(u + 5, z + 3, 12, 10, WHITE, homeGlass(glass, u, z, 7));
  for (let x = -4; x < 26; x++) {
    const top = z + 15 + Math.round(13 * (1 - Math.abs(x - 10.5) / 15));
    model.box([u + x, -11, top - 3], [u + x, BACK - 3, top], x % 6 === 0 ? roof[0] : roof[1]);
    model.set(u + x, -11, top, roof[2]);
    if (x >= 0 && x < 22) {
      model.box([u + x, -8, z + 14], [u + x, BACK - 4, top - 3], plaster);
    }
  }
}

/** White walls under a red cushion of a roof, the ball over the doors. */
function careFront(model: VoxelModel, left: number, cells: number): void {
  const [from, to] = [left + 3, left + cells * CELL - 4];
  const middle = left + (cells * CELL) / 2;
  for (let z = 0; z < 44; z++) {
    const color: VoxelColor = z < 6 ? STONE[1] : z < 8 ? "#c7ccd0" : z > 40 ? "#d9d4c8" : "#fbf7ee";
    model.box([from, FRONT, z], [to, BACK, z], color);
  }
  for (let step = 0; step < 24; step++) {
    const inset = Math.round(14 * (1 - Math.sqrt(1 - (step / 24) ** 2)));
    const color =
      step < 3
        ? RED_TILES[2]
        : step % 7 === 0
          ? RED_TILES[0]
          : step > 20
            ? RED_TILES[2]
            : RED_TILES[1];
    model.box(
      [from - 3 + inset, EAVE + inset, 44 + step],
      [to + 3 - inset, BACK, 44 + step],
      color,
    );
  }
  deepen(model, left, cells);
  for (const x of [from, to]) {
    sideWindows(model, x, 16, 17, SHOP_GLASS);
  }
  const sheet = new WallSheet(model, FRONT);
  sheet.rect(middle - 23, 0, 46, 40, RED_TILES[1], 3);
  sheet.rect(
    middle - 19,
    0,
    38,
    36,
    (a, b) => {
      const isRail = a < 2 || a > 35 || Math.abs(a - 18.5) < 1.5 || b > 33;
      return isRail ? WHITE : ((a % 19) + 36 - b) % 21 > 14 ? SHOP_GLASS[1] : SHOP_GLASS[0];
    },
    3,
  );
  for (const u of [from + 7, to - 27]) {
    sheet.window(u, 16, 20, 17, "#d9d4c8", SHOP_GLASS);
  }
  // The sign stands before the roof.
  model.box([middle - 17, EAVE, 42], [middle + 16, 4, 45], RED_TILES[0]);
  new WallSheet(model, EAVE + 3).ball(middle, 57, 14, "#e2403a", 3);
  model.box([middle - 21, EAVE, 0], [middle + 20, FRONT - 1, 0], RED_TILES[1]);
}

const FISH = [
  "......####......",
  "#...########....",
  "##.###########..",
  "############.##.",
  "################",
  "##.###########..",
  "#...########....",
  "......####......",
];

/** A shopping bag with a capture ball on it: nothing to translate. */
function bagSign(sheet: WallSheet, middle: number): void {
  const [ink, bag, fold] = ["#2f4a7a", "#f7cf57", "#dd9f3a"];
  // The handle, then the bag, a little wider at its foot.
  sheet.rect(
    middle - 8,
    67,
    16,
    8,
    (a, b) => {
      const far = Math.hypot(a - 7.5, b);
      return far < 8 && far > 5 ? ink : null;
    },
    2,
  );
  sheet.rect(
    middle - 16,
    43,
    32,
    26,
    (a, b) => {
      const edge = Math.min(a, 31 - a) - (b >> 3);
      return edge < 0 ? null : edge < 2 || b < 2 || b > 23 ? ink : b < 6 ? fold : bag;
    },
    3,
  );
  sheet.ball(middle, 56, 9, "#e2403a", 4);
}

/** A shop: its colours, its sign and what the window holds. */
export interface Shop {
  readonly tones: Tones;
  /** Painted around `middle`, from the top of the awning up. */
  readonly sign: (sheet: WallSheet, middle: number) => void;
  readonly goods: readonly VoxelColor[];
}

export const CORNER_SHOP: Shop = {
  tones: BLUE_TILES,
  sign: bagSign,
  goods: ["#e2504a", "#f2c14e", "#7ccf7a", "#b48be0"],
};

export const FISH_SHOP: Shop = {
  tones: ["#1f7a7a", "#2fa39a", "#8fe0d0"],
  sign: (sheet, middle) => {
    sheet.rect(middle - 13, 44, 26, 14, WHITE, 2);
    sheet.drawing(middle - 8, 47, FISH, { "#": "#1f7a7a" }, { out: 3 });
  },
  goods: ["#e8866a", "#9fb8cc", "#f2c14e", "#7fa6c8"],
};

/** A coloured parapet, a striped awning, goods in the window. */
function shopFront(model: VoxelModel, left: number, cells: number, look: Shop): void {
  const [from, to] = [left + 3, left + cells * CELL - 4];
  const middle = left + (cells * CELL) / 2;
  const [dark, base, light] = look.tones;
  for (let z = 0; z < 62; z++) {
    const color: VoxelColor =
      z < 6 ? STONE[1] : z < 40 ? "#fbf7ee" : z < 43 ? light : z > 58 ? light : base;
    model.box([from - (z > 58 ? 2 : 0), FRONT, z], [to + (z > 58 ? 2 : 0), BACK, z], color);
  }
  deepen(model, left, cells);
  for (const x of [from, to]) {
    sideWindows(model, x, 14, 17, SHOP_GLASS);
  }
  const sheet = new WallSheet(model, FRONT);
  look.sign(sheet, middle);
  const door = to - 34;
  sheet.rect(door - 2, 0, 28, 34, dark, 1);
  sheet.rect(
    door,
    0,
    24,
    31,
    (a, b) =>
      a < 2 || a > 21 || b < 3 || b > 28
        ? WHITE
        : (a + 31 - b) % 19 > 12
          ? SHOP_GLASS[1]
          : SHOP_GLASS[0],
    1,
  );
  const shown = door - from - 18;
  sheet.rect(from + 8, 9, shown + 4, 22, WHITE, 1);
  sheet.rect(
    from + 10,
    11,
    shown,
    18,
    (a, b) => {
      const isGood = b % 9 < 5 && a % 9 > 1 && a % 9 < 7;
      return b % 9 === 8
        ? "#8a5636"
        : isGood
          ? (look.goods[(Math.floor(a / 9) + Math.floor(b / 9)) % look.goods.length] ?? WHITE)
          : SHOP_GLASS[1];
    },
    1,
  );
  for (let out = 0; out < 6; out++) {
    for (let x = from; x <= to; x++) {
      const isStripe = Math.floor((x - from) / 7) % 2 === 0;
      model.box(
        [x, FRONT - 1 - out, 40 - out],
        [x, FRONT - 1 - out, 41 - out],
        isStripe ? base : WHITE,
      );
    }
  }
}

const ANCHOR = [
  "......##......",
  ".....#..#.....",
  "......##......",
  "...########...",
  "......##......",
  "......##......",
  "......##......",
  "#.....##.....#",
  "##....##....##",
  ".##...##...##.",
  "..##########..",
  "....######....",
];

/** How far a boat shed goes back, in cells: long enough for the boats it holds. */
export const SHED_DEPTH = 6;

/** A boat shed: planks, a wide door on its rail, a hoist under the gable, windows along its sides. */
function shed(model: VoxelModel, left: number, cells: number, paint: Tones): void {
  const [from, to] = [left + 3, left + cells * CELL - 4];
  const middle = left + (cells * CELL) / 2;
  const half = (to - from) / 2;
  const last = EAVE + SHED_DEPTH * CELL - 3;
  for (let x = from; x <= to; x++) {
    const top = 58 + Math.round(30 * (1 - Math.abs(x - middle + 0.5) / half));
    for (let z = 0; z < top; z++) {
      const plank = Math.floor((x - from) / 7);
      const color: VoxelColor =
        z < 5
          ? STONE[1]
          : (x - from) % 7 === 0
            ? paint[0]
            : grain(plank, z >> 4, 2) > 0.72
              ? paint[2]
              : paint[1];
      model.box([x, FRONT, z], [x, last, z], color);
    }
    for (let y = EAVE + 2; y <= last + 2; y++) {
      model.box([x, y, top], [x, y, top + 3], (y - EAVE) % 12 === 0 ? "#4a505d" : "#59606e");
    }
    model.box([x, EAVE + 2, top + 3], [x, EAVE + 3, top + 3], "#98a1ae");
  }
  for (const x of [from, to]) {
    for (let y = FRONT; y <= last; y++) {
      const along = (y - FRONT) % 32;
      for (let z = 5; z < 58; z++) {
        const isPost = along < 3 || z > 54;
        const isWindow = along > 8 && along < 26 && z > 24 && z < 42;
        const isFrame = along < 11 || along > 23 || z < 27 || z > 39 || along === 17;
        const plank =
          (y - FRONT) % 7 === 0 ? 0 : grain(Math.floor((y - FRONT) / 7), z >> 4, 5) > 0.72 ? 2 : 1;
        const pane = z > 35 ? SHOP_GLASS[1] : SHOP_GLASS[0];
        model.set(x, y, z, isWindow ? (isFrame ? WHITE : pane) : paint[isPost ? 0 : plank]);
      }
    }
  }
  const sheet = new WallSheet(model, FRONT);
  const wide = Math.round(half * 0.62);
  sheet.rect(middle - wide - 3, 0, wide * 2 + 6, 47, WHITE, 1);
  sheet.rect(
    middle - wide,
    0,
    wide * 2,
    44,
    (a, b) => {
      const leaf = a % wide;
      const isFrame = leaf < 3 || leaf > wide - 4 || b < 3 || b > 40;
      const isBrace = Math.abs((leaf / wide) * 44 - b) < 2.2;
      return isFrame || isBrace ? "#8a5636" : a % 6 === 0 ? "#a5683f" : "#c98a52";
    },
    2,
  );
  sheet.rect(middle - wide - 8, 46, wide * 2 + 16, 2, "#3b4252", 4);
  sheet.rect(middle - 12, 52, 24, 20, WHITE, 1);
  sheet.drawing(middle - 7, 56, ANCHOR, { "#": "#2b5f97" }, { out: 2 });
  model.box([middle - 2, EAVE - 6, 78], [middle + 1, FRONT, 81], "#6b4029");
  model.box([middle - 1, EAVE - 5, 66], [middle, EAVE - 5, 78], "#3b4252");
}

/** Pickets and a hedge behind them, low enough to stay in front of the street. */
function hedge(): VoxelModel {
  const model = new VoxelModel();
  const [from, to] = [-CELL / 2, CELL / 2 - 1];
  for (let x = from; x <= to; x++) {
    for (let y = -3; y <= 9; y++) {
      const top = 11 + Math.round(grain(x >> 2, y >> 2, 3) * 3);
      for (let z = 0; z <= top; z++) {
        const tone = grain(x >> 1, y >> 1, z >> 1);
        model.set(
          x,
          y,
          z,
          z === top || tone > 0.8 ? "#8ccf62" : tone < 0.3 || z < 3 ? "#35804a" : "#4faa55",
        );
      }
    }
    if ((x - from) % 5 < 3) {
      model.box([x, -8, 0], [x, -8, (x - from) % 5 === 1 ? 10 : 9], WHITE);
    }
    model.box([x, -7, 3], [x, -7, 4], "#d8cdbd");
    model.box([x, -7, 7], [x, -7, 8], "#d8cdbd");
  }
  return model;
}

/** Where the street leaves the village: two posts, their arch and trees behind. */
function gate(model: VoxelModel, left: number, cells: number): void {
  const [from, to] = [left + 3, left + cells * CELL - 4];
  for (const x of [from, to - 4]) {
    model.box([x, -4, 0], [x + 4, 0, 50], "#8a5636");
    model.box([x - 1, -5, 0], [x + 5, 1, 6], STONE[1]);
    model.box([x - 1, -5, 50], [x + 5, 1, 52], "#6b4029");
  }
  model.box([from - 1, -4, 40], [to + 1, 0, 49], "#a5683f");
  model.box([from + 6, -5, 42], [to - 6, -5, 47], WHITE);
  new WallSheet(model, -5).ball((from + to + 1) / 2, 45, 7, "#e2403a", 1);
}

function tree(model: VoxelModel, x: number, height: number, seed: number): void {
  limb(model, [x, 4, 0], [x, 4, height * 0.5], 3.4, 2.6, "#8a5636");
  foliage(model, [x, 2, height * 0.68], [13, 9, height * 0.32], "#4faa55", {
    tufts: 18,
    tuft: 6,
    seed,
  });
}

const BED = [
  "#.............",
  "#..##.........",
  "#.####........",
  "#.############",
  "##############",
  "##############",
  "#............#",
  "#............#",
];

/** A bed on a board over the door: one sleeps here. */
function innSign(model: VoxelModel, middle: number): void {
  const sheet = new WallSheet(model, FRONT);
  sheet.rect(middle - 13, 39, 26, 14, "#6b4029", 4);
  sheet.rect(middle - 11, 40, 22, 12, "#ffe7a8", 5);
  sheet.drawing(middle - 7, 42, BED, { "#": "#8f3a34" }, { out: 6 });
}

export type Lot =
  | { readonly kind: "cottage" | "inn"; readonly cells: number; readonly look: Cottage }
  | { readonly kind: "shop"; readonly cells: number; readonly look: Shop }
  | { readonly kind: "shed"; readonly cells: number; readonly paint: Tones }
  | { readonly kind: "own"; readonly cells: number; readonly draw: DrawFront }
  | { readonly kind: "care" | "hedge" | "gate" | "grove" | "open"; readonly cells: number };

/** Draws a front of its own. `left`: its first voxel; the street is towards negative y. */
export type DrawFront = (model: VoxelModel, left: number, cells: number) => void;

function row(lots: readonly Lot[], total: number): VoxelModel {
  const model = new VoxelModel();
  let left = (-total * CELL) / 2;
  for (const lot of lots) {
    const { kind, cells } = lot;
    if (kind === "cottage" || kind === "inn") {
      cottage(model, left, cells, lot.look);
      if (kind === "inn") {
        innSign(model, left + lot.look.door + 11);
      }
    } else if (kind === "shop") {
      shopFront(model, left, cells, lot.look);
    } else if (kind === "shed") {
      shed(model, left, cells, lot.paint);
    } else if (kind === "own") {
      lot.draw(model, left, cells);
    } else if (kind === "care") {
      careFront(model, left, cells);
    } else if (kind === "gate") {
      gate(model, left, cells);
    } else if (kind === "grove") {
      for (let i = 0; i < cells; i++) {
        tree(model, left + 12 + i * CELL, 52 + ((i * 13) % 17), 7 + i);
      }
    }
    left += cells * CELL;
  }
  shade(model, "#4faa55", ["#2f7d4c", "#4faa55", "#9bd668"]);
  return model;
}

type Edge = "x-min" | "y-min" | "x-max" | "y-max";
const SIDES: Readonly<Record<Edge, { readonly turns: number; readonly name: string }>> = {
  "y-min": { turns: 0, name: "nord" },
  "x-min": { turns: 1, name: "ouest" },
  "y-max": { turns: 2, name: "sud" },
  "x-max": { turns: 3, name: "est" },
};

/**
 * The four sides of a town, each from left to right as seen from the street. The hedges stay up
 * whatever the view: they are scenery, on the cell where the fronts stand.
 */
export function streetSides(
  mapId: string,
  [width, height]: readonly [number, number],
  sides: Readonly<Partial<Record<Edge, readonly Lot[]>>>,
): Required<Pick<MapDrawing, "walls" | "scenery">> {
  const own = (id: string, name: string, tall: number, build: () => VoxelModel): Prop => ({
    id: `${mapId}-${id}`,
    name,
    family: "Façades",
    note: "",
    footprint: [1, 1],
    height: tall,
    build,
  });
  const low = own("haie", "Haie", 0.5, hedge);
  const walls: Record<string, { prop: Prop; keep: number; offset: number }> = {};
  const scenery: (PlacedObject & { x: number; y: number })[] = [];
  for (const [edge, lots] of Object.entries(sides) as [Edge, readonly Lot[]][]) {
    const { turns, name } = SIDES[edge];
    const length = edge.startsWith("x") ? height : width;
    const total = lots.reduce((sum, { cells }) => sum + cells, 0);
    if (total !== length) {
      throw new Error(`Façades ${edge} : ${total} cases au lieu de ${length}`);
    }
    const front = own(`facades-${name}`, "Façades", 4, () => row(lots, total));
    walls[edge] = { prop: front, keep: 0, offset: 0.5 };
    let at = 0;
    for (const { kind, cells } of lots) {
      for (let cell = at; kind === "hedge" && cell < at + cells; cell++) {
        const last = length - 1 - cell;
        const place = {
          "y-min": { x: cell, y: -1 },
          "x-min": { x: -1, y: last },
          "y-max": { x: last, y: height },
          "x-max": { x: width, y: cell },
        }[edge];
        scenery.push({ prop: low, turns, ...place });
      }
      at += cells;
    }
  }
  return { walls, scenery };
}

/** A house of the second row, in cells: its front, its depth. */
const [LONG, DEEP] = [4, 3];

export function backHouse(mapId: string, name: string, look: Cottage): Prop {
  return {
    id: `${mapId}-maison-${name}`,
    name: "Maison",
    family: "Façades",
    note: "",
    footprint: [LONG, DEEP],
    height: 5,
    build: () => {
      const drawn = new VoxelModel();
      cottage(drawn, (-LONG * CELL) / 2, LONG, look);
      return drawn.movedBy([0, -BACK - 1, 0]);
    },
  };
}

/** The second row, a lane behind the fronts. `at`: the first cell of the house along its side. */
export function backRow(
  [width, height]: readonly [number, number],
  homes: readonly { readonly edge: Edge; readonly at: number; readonly prop: Prop }[],
): {
  readonly houses: readonly (PlacedObject & { x: number; y: number })[];
  readonly isBuilt: (x: number, y: number) => boolean;
} {
  const houses = homes.map(({ edge, at, prop }) => ({
    prop,
    turns: SIDES[edge].turns,
    ...{
      "y-min": { x: at, y: -5 },
      "x-min": { x: -7, y: at + LONG - 1 },
      "y-max": { x: at, y: height + 6 },
      "x-max": { x: width + 4, y: at + LONG - 1 },
    }[edge],
  }));
  const isBuilt = (x: number, y: number): boolean =>
    houses.some((home) => {
      const [wide, deep] = home.turns % 2 === 0 ? [LONG, DEEP] : [DEEP, LONG];
      return x >= home.x && x < home.x + wide && y <= home.y && y > home.y - deep;
    });
  return { houses, isBuilt };
}
