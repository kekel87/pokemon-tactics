/**
 * Village fronts at the size of their people: a door is as tall as a trainer. One cell deep, flat
 * behind: they are only ever seen from the street.
 */
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { foliage, grain, limb, shade } from "./kit.js";
import { WallSheet } from "./sheet.js";

const CELL = 24;
/** The wall, set back from the street so that eaves and steps stay on the front's own cell. */
const WALL = -6;
const BACK = 11;
const EAVE = -12;

type Tones = readonly [dark: VoxelColor, base: VoxelColor, light: VoxelColor];
const GLASS = ["#7cc0e4", "#d3f0fc", "#5c9fc9"] as const;
const WARM_GLASS = ["#ffd88a", "#fff2c4", "#e8a94f"] as const;
const STONE = ["#7d828c", "#9399a2", "#b0b5ba"] as const;
const WHITE = "#fff7e6";

const RED_TILES: Tones = ["#a8363a", "#d6504a", "#f07f63"];
const BLUE_TILES: Tones = ["#35588f", "#4f83bb", "#86b6df"];
const GREEN_TILES: Tones = ["#33704f", "#4c9a68", "#86c98a"];
const OCHRE_TILES: Tones = ["#a8652a", "#d98d3f", "#f4bd6c"];

interface Cottage {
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

function cottage(model: VoxelModel, left: number, cells: number, look: Cottage): void {
  const { roof, plaster, beam = "#8a5636", storeys = 1, isLit = false } = look;
  const [from, to] = [left + 4, left + cells * CELL - 5];
  const wallTop = storeys === 1 ? 43 : 76;
  const rise = storeys === 1 ? 34 : 28;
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
      model.box([x, WALL, z], [x, BACK, z], color);
    }
  }
  // Under the slope, the wall goes on: its ends are seen at the end of a row.
  for (let y = WALL; y <= BACK; y++) {
    const top = wallTop + Math.round(rise * ((y - EAVE) / (BACK - EAVE)) ** 0.92) - 3;
    model.box([from, y, wallTop], [to, y, Math.max(wallTop, top)], plaster[1]);
  }
  slope(model, [left + 1, left + cells * CELL - 2], wallTop, rise, roof);

  const sheet = new WallSheet(model, WALL);
  const door = left + look.door;
  sheet.rect(door - 3, 0, 28, 38, beam, 2);
  sheet.rect(door, 0, 22, 35, (a) => (a % 6 === 0 ? "#5a3a2a" : look.doorColor), 2);
  sheet.rect(door + 5, 21, 12, 9, glass[0], 2);
  sheet.rect(door + 5, 26, 5, 4, glass[1], 2);
  sheet.rect(door + 18, 15, 2, 3, "#ffd75e", 4);
  model.box([door - 4, WALL - 6, 0], [door + 25, WALL - 1, 1], STONE[2]);
  // A lantern beside the door.
  sheet.rect(door + 28, 27, 4, 6, "#ffe08a", 4);
  sheet.rect(door + 28, 33, 4, 1, "#3b4252", 4);

  const levels = storeys === 1 ? [18] : [18, 51];
  for (const [level, z] of levels.entries()) {
    for (const at of look.windows) {
      const u = left + at;
      sheet.window(u, z, 16, 15, WHITE, glass);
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
      sheet.window(door + 3, z, 16, 15, WHITE, glass);
    }
  }
  if (look.dormer !== undefined) {
    dormer(model, left + look.dormer, wallTop + 6, roof, plaster[0], glass);
  }
  if (look.chimney !== undefined) {
    const u = left + look.chimney;
    const base = wallTop + rise - 12;
    for (let z = base; z < base + 24; z++) {
      for (let x = u; x < u + 10; x++) {
        for (let y = 2; y < 10; y++) {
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
  model.box([u, -8, z], [u + 21, 8, z + 14], plaster);
  new WallSheet(model, -8).window(u + 5, z + 3, 12, 10, WHITE, glass);
  for (let x = -4; x < 26; x++) {
    const top = z + 15 + Math.round(13 * (1 - Math.abs(x - 10.5) / 15));
    model.box([u + x, -11, top - 3], [u + x, 9, top], x % 6 === 0 ? roof[0] : roof[1]);
    model.set(u + x, -11, top, roof[2]);
    if (x >= 0 && x < 22) {
      model.box([u + x, -8, z + 14], [u + x, 8, top - 3], plaster);
    }
  }
}

/** White walls under a red cushion of a roof, the ball over the doors. */
function careFront(model: VoxelModel, left: number, cells: number): void {
  const [from, to] = [left + 3, left + cells * CELL - 4];
  const middle = left + (cells * CELL) / 2;
  for (let z = 0; z < 44; z++) {
    const color: VoxelColor = z < 6 ? STONE[1] : z < 8 ? "#c7ccd0" : z > 40 ? "#d9d4c8" : "#fbf7ee";
    model.box([from, WALL, z], [to, BACK, z], color);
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
  const sheet = new WallSheet(model, WALL);
  sheet.rect(middle - 23, 0, 46, 40, RED_TILES[1], 3);
  sheet.rect(
    middle - 19,
    0,
    38,
    36,
    (a, b) => {
      const isRail = a < 2 || a > 35 || Math.abs(a - 18.5) < 1.5 || b > 33;
      return isRail ? WHITE : ((a % 19) + 36 - b) % 21 > 14 ? GLASS[1] : GLASS[0];
    },
    3,
  );
  for (const u of [from + 7, to - 27]) {
    sheet.window(u, 16, 20, 17, "#d9d4c8", GLASS);
  }
  // The sign stands before the roof.
  model.box([middle - 17, EAVE, 42], [middle + 16, 4, 45], RED_TILES[0]);
  new WallSheet(model, EAVE + 3).ball(middle, 57, 14, "#e2403a", 3);
  model.box([middle - 21, EAVE, 0], [middle + 20, WALL - 1, 0], RED_TILES[1]);
}

const MART = [
  "#...#..##..###..###",
  "##.##.#..#.#..#..#.",
  "#.#.#.####.###...#.",
  "#...#.#..#.#.#...#.",
  "#...#.#..#.#..#..#.",
];

/** Blue parapet, a striped awning, goods in the window. */
function shopFront(model: VoxelModel, left: number, cells: number): void {
  const [from, to] = [left + 3, left + cells * CELL - 4];
  const middle = left + (cells * CELL) / 2;
  for (let z = 0; z < 62; z++) {
    const color: VoxelColor =
      z < 6
        ? STONE[1]
        : z < 40
          ? "#fbf7ee"
          : z < 43
            ? BLUE_TILES[2]
            : z > 58
              ? BLUE_TILES[2]
              : BLUE_TILES[1];
    model.box([from - (z > 58 ? 2 : 0), WALL, z], [to + (z > 58 ? 2 : 0), BACK, z], color);
  }
  const sheet = new WallSheet(model, WALL);
  sheet.rect(middle - 24, 44, 48, 14, WHITE, 2);
  sheet.drawing(middle - 19, 46, MART, { "#": BLUE_TILES[0] }, { out: 3, scale: 2 });
  const door = to - 34;
  sheet.rect(door - 2, 0, 28, 34, BLUE_TILES[0], 1);
  sheet.rect(
    door,
    0,
    24,
    31,
    (a, b) =>
      a < 2 || a > 21 || b < 3 || b > 28 ? WHITE : (a + 31 - b) % 19 > 12 ? GLASS[1] : GLASS[0],
    1,
  );
  const goods: readonly VoxelColor[] = ["#e2504a", "#f2c14e", "#7ccf7a", "#b48be0"];
  sheet.rect(from + 8, 9, 58, 22, WHITE, 1);
  sheet.rect(
    from + 10,
    11,
    54,
    18,
    (a, b) => {
      const isGood = b % 9 < 5 && a % 9 > 1 && a % 9 < 7;
      return b % 9 === 8
        ? "#8a5636"
        : isGood
          ? (goods[(Math.floor(a / 9) + Math.floor(b / 9)) % goods.length] ?? WHITE)
          : GLASS[1];
    },
    1,
  );
  for (let out = 0; out < 6; out++) {
    for (let x = from; x <= to; x++) {
      const isStripe = Math.floor((x - from) / 7) % 2 === 0;
      model.box(
        [x, WALL - 1 - out, 40 - out],
        [x, WALL - 1 - out, 41 - out],
        isStripe ? BLUE_TILES[1] : WHITE,
      );
    }
  }
}

/** Pickets and a hedge behind them, low enough to stay in front of the street. */
function hedge(model: VoxelModel, left: number, cells: number): void {
  const [from, to] = [left + 1, left + cells * CELL - 2];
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

export interface StreetSide {
  /** Goes down when it stands before the street. */
  readonly front: () => VoxelModel;
  /** Always there: foundations, hedges and steps. */
  readonly foot: () => VoxelModel;
}

type Lot =
  | { readonly kind: "cottage"; readonly cells: number; readonly look: Cottage }
  | { readonly kind: "care" | "shop" | "hedge" | "gate" | "grove"; readonly cells: number };

function streetSide(lots: readonly Lot[]): StreetSide {
  const total = lots.reduce((sum, { cells }) => sum + cells, 0) * CELL;
  const each = (visit: (lot: Lot, left: number) => void): void => {
    let left = -total / 2;
    for (const lot of lots) {
      visit(lot, left);
      left += lot.cells * CELL;
    }
  };
  return {
    front: () => {
      const model = new VoxelModel();
      each((lot, left) => {
        switch (lot.kind) {
          case "cottage":
            cottage(model, left, lot.cells, lot.look);
            break;
          case "care":
            careFront(model, left, lot.cells);
            break;
          case "shop":
            shopFront(model, left, lot.cells);
            break;
          case "gate":
            gate(model, left, lot.cells);
            break;
          case "grove":
            for (let i = 0; i < lot.cells; i++) {
              tree(model, left + 12 + i * CELL, 52 + ((i * 13) % 17), 7 + i);
            }
            break;
          case "hedge":
            break;
        }
      });
      shade(model, "#4faa55", ["#2f7d4c", "#4faa55", "#9bd668"]);
      return model;
    },
    foot: () => {
      const model = new VoxelModel();
      each((lot, left) => {
        if (lot.kind === "hedge") {
          hedge(model, left, lot.cells);
        } else if (lot.kind !== "gate" && lot.kind !== "grove") {
          const [from, to] = [left + 2, left + lot.cells * CELL - 3];
          for (let x = from; x <= to; x++) {
            for (let y = WALL - 1; y <= BACK; y++) {
              const isRim = x < from + 3 || x > to - 3 || y < WALL + 2 || y > BACK - 3;
              const isJoint = (x - from) % 12 === 0 || (y - WALL + 1) % 9 === 0;
              model.box(
                [x, y, 0],
                [x, y, isRim ? 2 : 1],
                isRim ? STONE[2] : isJoint ? STONE[0] : STONE[1],
              );
            }
          }
        }
      });
      return model;
    },
  };
}

const CREAM = ["#f6e8c9", "#e2cda6"] as const;
const PALE = ["#f7f3ea", "#dcdcd8"] as const;
const ROSE = ["#f3d3bf", "#dfb59c"] as const;

/** The four sides of the square, the first two in the back of the default view. */
export const STREET: Readonly<Record<"left" | "right" | "farRight" | "farLeft", StreetSide>> = {
  left: streetSide([
    {
      kind: "cottage",
      cells: 5,
      look: {
        roof: RED_TILES,
        plaster: CREAM,
        door: 50,
        doorColor: "#c96a3c",
        windows: [18, 90],
        shutters: "#5b9f6a",
        dormer: 22,
        chimney: 92,
      },
    },
    { kind: "hedge", cells: 1 },
    { kind: "care", cells: 5 },
    {
      kind: "cottage",
      cells: 3,
      look: {
        roof: OCHRE_TILES,
        plaster: PALE,
        storeys: 2,
        door: 12,
        doorColor: "#4f83bb",
        windows: [47],
        beam: "#7a4a30",
      },
    },
  ]),
  right: streetSide([
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: GREEN_TILES,
        plaster: ROSE,
        door: 56,
        doorColor: "#7d5236",
        windows: [20],
        shutters: "#4f83bb",
        dormer: 54,
      },
    },
    { kind: "gate", cells: 3 },
    { kind: "shop", cells: 5 },
  ]),
  farRight: streetSide([
    { kind: "grove", cells: 2 },
    {
      kind: "cottage",
      cells: 5,
      look: {
        roof: BLUE_TILES,
        plaster: PALE,
        door: 48,
        doorColor: "#d6504a",
        windows: [17, 88],
        shutters: "#35588f",
        dormer: 76,
        chimney: 12,
      },
    },
    { kind: "hedge", cells: 2 },
    {
      kind: "cottage",
      cells: 5,
      look: {
        roof: OCHRE_TILES,
        plaster: CREAM,
        storeys: 2,
        door: 48,
        doorColor: "#5b9f6a",
        windows: [16, 88],
        isLit: true,
        chimney: 96,
      },
    },
  ]),
  farLeft: streetSide([
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: RED_TILES,
        plaster: ROSE,
        door: 14,
        doorColor: "#7d5236",
        windows: [58],
        shutters: "#a8363a",
        chimney: 70,
      },
    },
    { kind: "hedge", cells: 1 },
    { kind: "grove", cells: 2 },
    {
      kind: "cottage",
      cells: 5,
      look: {
        roof: GREEN_TILES,
        plaster: PALE,
        door: 50,
        doorColor: "#c96a3c",
        windows: [18, 90],
        shutters: "#4c9a68",
        dormer: 80,
      },
    },
  ]),
};
