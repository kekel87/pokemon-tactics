import { type Vector, type VoxelColor, VoxelModel } from "../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp, shade } from "./kit.js";

const SKIN: VoxelColor = "#ff00ff";
const STONE: Ramp = ["#7d8494", "#a9b0b8", "#d3d8d8"];
const WOOD = ["#6b4029", "#8a5636", "#b07a4a"] as const;

/** A round stone wall, hollow or full, its blocks marked. */
function ring(
  model: VoxelModel,
  [bottom, top]: readonly [number, number],
  [inner, outer]: readonly [number, number],
): void {
  for (let x = -Math.ceil(outer); x < outer; x++) {
    for (let y = -Math.ceil(outer); y < outer; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far > outer || far < inner) {
        continue;
      }
      const around = Math.floor(((Math.atan2(y + 0.5, x + 0.5) + Math.PI) * 6) / Math.PI);
      for (let z = bottom; z <= top; z++) {
        const row = Math.floor((z - bottom) / 4);
        const tone = grain(around + row * 0.5, row, 3) > 0.55 ? STONE[2] : STONE[1];
        model.set(x, y, z, z === top ? STONE[2] : (z - bottom) % 4 === 3 ? STONE[0] : tone);
      }
    }
  }
}

function disc(
  model: VoxelModel,
  radius: number,
  z: number,
  color: VoxelColor,
  light: VoxelColor,
): void {
  for (let x = -radius; x < radius; x++) {
    for (let y = -radius; y < radius; y++) {
      if (Math.hypot(x + 0.5, y + 0.5) <= radius) {
        model.set(x, y, z, (x * 2 + y * 3 + 90) % 13 < 2 ? light : color);
      }
    }
  }
}

function well(): VoxelModel {
  const model = new VoxelModel();
  ring(model, [0, 11], [7, 10.5]);
  disc(model, 7, 6, "#3f86c4", "#8fd0f0");
  for (const x of [-10, 8]) {
    model.box([x, -1, 8], [x + 1, 0, 30], WOOD[1]);
  }
  limb(model, [-9, -0.5, 22], [9, -0.5, 22], 1.2, 1.2, WOOD[0]);
  model.box([0, 0, 15], [0, 0, 22], "#e8d9b0");
  blob(model, [0.5, 0.5, 13], [2.6, 2.6, 2.6], WOOD[2], 5);
  for (let y = -10; y < 10; y++) {
    const z = 37 - Math.round(Math.abs(y + 0.5) * 0.8);
    for (let x = -12; x < 12; x++) {
      const isDark = Math.floor(Math.abs(y + 0.5)) % 4 === 3 || (x + 24) % 6 === 0;
      model.box([x, y, z - 1], [x, y, z], isDark ? "#a8363a" : "#d6504a");
    }
  }
  return model;
}

/** The red gate of a shrine: a post in each outer cell, and the middle one left free. */
function torii(): VoxelModel {
  const model = new VoxelModel();
  for (const side of [-1, 1]) {
    limb(model, [side * 25, 0, 0], [side * 22.5, 0, 56], 3.2, 2.8, "#d9452f");
    limb(model, [side * 25, 0, 0], [side * 24.7, 0, 6], 4.2, 4, "#3b4252");
  }
  model.box([-29, -2, 44], [28, 1, 47], "#d9452f");
  model.box([-3, -2, 48], [2, 1, 55], "#ffd75e");
  for (let x = -35; x < 35; x++) {
    const curl = Math.round(5 * (Math.abs(x + 0.5) / 35) ** 3);
    model.box([x, -3, 56 + curl], [x, 2, 59 + curl], "#d9452f");
    model.box([x, -4, 60 + curl], [x, 3, 62 + curl], "#3b4252");
    model.box([x, -4, 62 + curl], [x, 3, 62 + curl], "#566b86");
  }
  return model;
}

function streetLamp(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1.5], [4.5, 4.5, 2.5], "#39495f", 4);
  limb(model, [0, 0, 2], [0, 0, 38], 1.5, 1.2, "#566b86");
  blob(model, [0, 0, 20], [2.2, 2.2, 1.2], "#39495f");
  blob(model, [0, 0, 39], [3.6, 3.6, 1.2], "#39495f");
  blob(model, [0, 0, 44], [4.6, 4.6, 5], "#ffe48a");
  blob(model, [0, 0, 45.5], [3, 3, 4.4], "#fff8d8");
  blob(model, [0, 0, 49.5], [4, 4, 1.4], "#39495f");
  blob(model, [0, 0, 51], [1.2, 1.2, 1.6], "#566b86");
  return model;
}

/** Rough planks between two logs, under a small shingle roof: grain, knots, nails and some moss. */
function signpost(): VoxelModel {
  const model = new VoxelModel();
  const [dark, brown, honey, pale] = ["#5a3826", "#8a5a38", "#b9824c", "#dcab6c"] as const;
  for (const x of [-8.5, 8.5]) {
    limb(model, [x, 1, 0], [x, 1, 27], 2.1, 1.9, brown);
  }
  model.paint((x, y, z) => {
    const strip = grain(x, y, 2);
    return z % 9 === 4 && strip > 0.4 ? dark : strip < 0.3 ? dark : strip > 0.75 ? honey : null;
  });
  // Three planks, none cut to the same length nor of the same wood.
  for (const [plank, [from, to, bottom]] of (
    [
      [-13, 11, 9],
      [-11, 13, 14],
      [-12, 11, 19],
    ] as const
  ).entries()) {
    for (let x = from; x <= to; x++) {
      for (let z = 0; z < 4; z++) {
        const vein = grain((x + plank * 7) >> 2, z, plank + 3);
        const isEnd = x === from || x === to;
        const color = isEnd
          ? pale
          : z === 0
            ? brown
            : z === 3 || vein > 0.72
              ? pale
              : vein < 0.2
                ? brown
                : honey;
        model.box([x, -3, bottom + z], [x, -1, bottom + z], color);
      }
    }
    for (const x of [-9, 8]) {
      model.set(x, -4, bottom + 2, "#c7ccd0");
    }
  }
  model.box([5, -3, 15], [6, -3, 16], dark);
  // Carved: an arrow on the middle plank, two lines of writing around it.
  model.box([-6, -4, 15], [2, -4, 16], dark);
  for (let i = 0; i < 3; i++) {
    model.box([3 + i, -4, 14 + i], [3 + i, -4, 17 - i], dark);
  }
  for (const [x, length, z] of [
    [-6, 4, 21],
    [0, 6, 21],
    [-6, 7, 11],
    [3, 3, 11],
  ] as const) {
    model.box([x, -4, z], [x + length - 1, -4, z], dark);
  }
  for (let y = -7; y < 9; y++) {
    const z = 33 - Math.round(Math.abs(y - 0.5) * 0.7);
    for (let x = -14; x < 14; x++) {
      const row = Math.floor(Math.abs(y - 0.5) / 3);
      const isJoint = Math.floor(Math.abs(y - 0.5)) % 3 === 2 || (x + row * 3 + 28) % 6 === 0;
      const isMoss = grain(x >> 2, y >> 1, 12) > 0.8;
      model.box([x, y, z - 1], [x, y, z], isMoss ? "#5b9c42" : isJoint ? dark : brown);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = (i < 6 ? -9 : 9) + Math.round(Math.cos(i * 2.4) * 3.4);
    const y = 1 + Math.round(Math.sin(i * 2.4) * 3.4);
    model.box([x, y, 0], [x, y, 2 + (i % 3)], i % 2 === 0 ? "#58b04a" : "#38963c");
  }
  return model;
}

function bench(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-9, 7]) {
    model.box([x, -4, 0], [x + 1, -3, 7], "#39495f");
    model.box([x, 3, 0], [x + 1, 4, 17], "#39495f");
  }
  for (const y of [-5, -2, 1]) {
    model.box([-11, y, 8], [10, y + 1, 9], y === -2 ? WOOD[1] : WOOD[2]);
  }
  for (const z of [12, 16]) {
    model.box([-11, 2, z], [10, 3, z + 2], z === 12 ? WOOD[1] : WOOD[2]);
  }
  return model;
}

const FOUNTAIN_FRAMES = 6;

/** Two basins and falling water: from one frame to the next, the foam goes down one step. */
function fountain(frame: number): VoxelModel {
  const model = new VoxelModel();
  const phase = frame / FOUNTAIN_FRAMES;
  ring(model, [0, 9], [19, 23]);
  for (let x = -19; x < 19; x++) {
    for (let y = -19; y < 19; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far <= 19) {
        // Rings leaving the place where the water lands.
        const wave = (Math.abs(far - 14.5) / 5 - phase + 2) % 1;
        const isLit = wave < 0.22 && grain(x >> 1, y >> 1, 4) > 0.35;
        model.set(x, y, 6, isLit ? "#a8def5" : "#4a9ad8");
      }
    }
  }
  limb(model, [0, 0, 0], [0, 0, 24], 4, 3, STONE[1]);
  for (let z = 20; z < 27; z++) {
    const radius = 4 + (z - 20) * 1.1;
    blob(model, [0, 0, z + 0.5], [radius, radius, 0.6], z === 26 ? STONE[2] : STONE[1]);
  }
  for (let x = -9; x < 9; x++) {
    for (let y = -9; y < 9; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far <= 9) {
        const isLit = (far / 4 - phase + 1) % 1 < 0.25 && grain(x >> 1, y >> 1, 7) > 0.35;
        model.set(x, y, 26, isLit ? "#a8def5" : "#4a9ad8");
      }
    }
  }
  const jet = 36 + Math.round(Math.sin(phase * 2 * Math.PI) * 0.8);
  limb(model, [0, 0, 26], [0, 0, jet], 1.4, 1, "#a8def5");
  blob(model, [0, 0, jet], [2.6, 2.6, 2], "#e6faff");
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    for (let step = 0; step <= 36; step++) {
      const along = step / 36;
      const far = 10 + along * 5.3;
      const z = 27 - 20 * along ** 1.6;
      const isFoam = (along * 4 - phase + i * 0.37 + 4) % 1 < 0.4;
      blob(
        model,
        [Math.cos(angle) * far, Math.sin(angle) * far, z],
        [1, 1, 1],
        isFoam ? "#e6faff" : "#8fd0f0",
      );
    }
    // Each at its own time: all together, the basin would flash.
    const spread = 2.5 + Math.sin((phase + i * 0.37) * 2 * Math.PI) * 0.5;
    blob(
      model,
      [Math.cos(angle) * 15.4, Math.sin(angle) * 15.4, 7],
      [spread, spread, 0.8],
      "#e6faff",
    );
  }
  return model;
}

/** The plinth of every statue: what stands on it starts at z = 12, or at 6 on a low one. */
function plinth(isLow = false): VoxelModel {
  const model = new VoxelModel();
  const top = isLow ? 4 : 10;
  model.box([-11, -11, 0], [10, 10, isLow ? 1 : 3], STONE[0]);
  model.box([-10, -10, isLow ? 2 : 4], [9, 9, top - 1], STONE[1]);
  model.box([-11, -11, top], [10, 10, top + 1], STONE[2]);
  model.box([-6, -11, isLow ? 1 : 5], [5, -11, isLow ? 3 : 8], "#e8b54a");
  return model;
}

function carved(model: VoxelModel, ramp: Ramp = STONE): void {
  shade(model, SKIN, ramp, { light: 0.5, shade: -0.1, rough: 0 });
}

const CARVED_DARK: VoxelColor = "#4a5160";
const BRONZE: Ramp = ["#7a5a2c", "#b88a3c", "#ecc873"];

function diglettStatue(): VoxelModel {
  const model = plinth();
  blob(model, [0, 0, 20], [7.5, 7.5, 13], SKIN, 2.6);
  blob(model, [0, -7.5, 21], [2.8, 2.4, 1.9], "#8f97a6");
  for (let x = -11; x < 11; x++) {
    for (let y = -11; y < 11; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far > 6 && far < 10.5) {
        model.box([x, y, 12], [x, y, 12 + Math.floor(grain(x >> 1, y >> 1, 5) * 3.4)], STONE[1]);
      }
    }
  }
  carved(model);
  for (const x of [-4, 2]) {
    model.box([x, -8, 24], [x + 1, -5, 27], CARVED_DARK);
  }
  return model;
}

type Part = readonly [centre: Vector, half: Vector];

/** Rounded masses given for the right side (x > 0) and mirrored, on a low plinth. */
function sculpt(middle: readonly Part[], pairs: readonly Part[]): VoxelModel {
  const model = plinth(true);
  for (const [centre, half] of middle) {
    blob(model, centre, half, SKIN);
  }
  for (const [[x, y, z], half] of pairs) {
    blob(model, [x, y, z], half, SKIN);
    blob(model, [-x, y, z], half, SKIN);
  }
  return model;
}

/** A flat shape standing up, drawn row by row from the top; `x` is the middle of its left edge. */
function plate(
  model: VoxelModel,
  rows: readonly string[],
  [x, y, top]: Vector,
  isMirrored: boolean,
  color: VoxelColor = SKIN,
): void {
  for (const [row, line] of rows.entries()) {
    for (const [column, cell] of [...line].entries()) {
      if (cell === "#") {
        const at = isMirrored ? -x - column - 1 : x + column;
        model.box([at, y, top - row], [at, y + 2, top - row], color);
      }
    }
  }
}

/** Two eyes set in the front of a head. */
function eyes(model: VoxelModel, x: number, y: number, z: number, size = 2): void {
  model.box([x, y, z], [x + size - 1, y + 4, z + size], CARVED_DARK);
  model.box([-x - size, y, z], [-x - 1, y + 4, z + size], CARVED_DARK);
}

function pikachuStatue(): VoxelModel {
  const model = sculpt(
    [
      [
        [0, 1, 15],
        [8, 7, 9],
      ],
      [
        [0, 0, 29],
        [9.5, 8, 8],
      ],
    ],
    [
      [
        [5, -5, 8.5],
        [3.4, 5, 2.4],
      ],
      [
        [6.5, -5, 18],
        [2.4, 3.4, 2.4],
      ],
    ],
  );
  const ear = ["...##", "..###", "..###", ".####", ".####", "####.", "####.", "####.", "####."];
  const tail = [
    "..#####",
    "..#####",
    "..#####",
    ".#####.",
    ".#####.",
    "####...",
    ".####..",
    "...###.",
    "..###..",
    ".###...",
    "###....",
  ];
  for (const isMirrored of [false, true]) {
    plate(model, ear, [4, 0, 43], isMirrored);
  }
  plate(model, tail, [4, 8, 30], false);
  carved(model, BRONZE);
  for (const isMirrored of [false, true]) {
    plate(model, ["...##", "..###", "..###"], [4, 0, 43], isMirrored, CARVED_DARK);
  }
  eyes(model, 3, -8, 29);
  for (const x of [-7, 7]) {
    blob(model, [x, -5.4, 26], [2.2, 2, 2.2], "#c4623a");
  }
  model.box([-1, -9, 27], [0, -7, 27], CARVED_DARK);
  return model;
}

/** The horned guard one meets on both sides of an old gym's door: the drill on its nose tells who it is. */
function rhydonStatue(): VoxelModel {
  const model = sculpt(
    [
      // Belly, chest, skull, muzzle, jaw.
      [
        [0, 2, 21],
        [10, 8.5, 11],
      ],
      [
        [0, 2, 31],
        [8, 7, 6],
      ],
      [
        [0, 0, 40],
        [8, 7, 6],
      ],
      [
        [0, -6, 38.5],
        [6, 5, 3.6],
      ],
      [
        [0, -5, 33.5],
        [5, 4.4, 1.8],
      ],
    ],
    [
      [
        [6, 1, 12],
        [5, 6, 6],
      ],
      [
        [6.4, -4.5, 8],
        [4, 5, 2],
      ],
      [
        [8.6, 1, 30],
        [3.6, 4, 4.4],
      ],
    ],
  );
  for (const side of [-1, 1]) {
    // The arms open, ready to grab; the plates behind the cheeks lie back.
    limb(model, [side * 10, 0, 28], [side * 9.6, -7, 23], 2.8, 2.2, SKIN);
    limb(model, [side * 7, 2, 41], [side * 11, 6, 44], 2.6, 0.8, SKIN);
  }
  for (const [z, reach] of [
    [42, 9],
    [32, 11],
    [22, 11.5],
  ] as const) {
    limb(model, [0, reach - 3, z], [0, reach, z + 3], 2, 0.7, SKIN);
  }
  limb(model, [0, 8, 15], [9, 9.5, 13.5], 3.6, 1, SKIN);
  carved(model);
  limb(model, [0, -8, 41], [0, -11, 53], 3.2, 0.6, SKIN);
  model.paint((x, y, z) =>
    model.colorAt(x, y, z) === SKIN ? BRONZE[z % 3 === 0 ? 0 : x < 0 ? 2 : 1] : null,
  );
  // Belly scales, the mouth, the claws.
  model.paint((x, y, z) => {
    if (y < -3 && z < 33 && Math.hypot((x + 0.5) / 6.6, (z - 21) / 10) < 1) {
      return z % 4 === 0 ? STONE[0] : STONE[2];
    }
    if (z === 35 && y < -3) {
      return CARVED_DARK;
    }
    return y < -7 && z > 5 && z < 9 && x % 3 === 0 ? CARVED_DARK : null;
  });
  for (const x of [-7, 5]) {
    model.box([x, -5, 41], [x + 1, -4, 42], CARVED_DARK);
  }
  return model;
}

function snorlaxStatue(): VoxelModel {
  const model = sculpt(
    [
      [
        [0, 1, 19],
        [11.5, 10, 13],
      ],
      [
        [0, -1, 34],
        [9, 7.5, 7],
      ],
    ],
    [
      [
        [7, -9, 9.5],
        [4, 3, 4],
      ],
      [
        [10.5, -4, 21],
        [2.6, 5, 5],
      ],
    ],
  );
  for (const isMirrored of [false, true]) {
    plate(model, ["..#.", ".##.", ".###", "####", "####"], [4, -1, 43], isMirrored);
  }
  carved(model, ["#4c5a70", "#6d7d92", "#93a3b3"]);
  model.paint((x, y, z) => {
    const across = Math.abs(x + 0.5);
    const isBelly = y < -3 && z < 28 && Math.hypot(across / 8.6, (z - 18) / 10) < 1;
    const isFace = y < -3 && z > 28 && Math.hypot(across / 7, (z - 33) / 4.6) < 1;
    return isBelly || isFace ? STONE[2] : null;
  });
  model.paint((x, y, z) => {
    const across = Math.abs(x + 0.5);
    const isEye = z === 34 && across > 2 && across < 6;
    const isMouth = z === 31 && across < 4;
    return y < -4 && (isEye || isMouth) ? CARVED_DARK : null;
  });
  for (const x of [-7, 7]) {
    blob(model, [x, -11.6, 9.5], [2, 1.2, 2], CARVED_DARK);
  }
  return model;
}

/** Painted like a shop sign and seen from its flank, round eye and gold crown: a town's whole pride. */
function magikarpStatue(): VoxelModel {
  const model = plinth(true);
  // The wave that carries it.
  for (const [x, height, wide] of [
    [-6, 9, 5],
    [1, 12, 5.5],
    [7, 8, 4],
  ] as const) {
    blob(model, [x, 0, 6], [wide, 6, height - 5], "#4a9ad8");
    blob(model, [x - 1, 0, height], [wide * 0.6, 4, 1.6], "#e6faff");
  }
  const gold: VoxelColor = "#ff00fe";
  const plain = (rows: readonly string[], x: number, top: number, thick: number): void => {
    for (const [row, line] of rows.entries()) {
      for (const [column, cell] of [...line].entries()) {
        if (cell === "#") {
          model.box([x + column, -thick, top - row], [x + column, thick - 1, top - row], gold);
        }
      }
    }
  };
  plain(
    [
      "#....",
      "##...",
      "###..",
      "####.",
      "#####",
      ".####",
      "#####",
      "####.",
      "###..",
      "##...",
      "#....",
    ],
    -14,
    32,
    2,
  );
  plain(
    ["..#...#...#", "..##..##..#", ".###.###.##", ".##########", "###########", "###########"],
    -4,
    41,
    2,
  );
  plain(["#####", ".####", "..###"], -3, 16, 1);
  blob(model, [1, 0, 26], [11, 6.5, 10], SKIN, 2.2);
  carved(model, ["#a83038", "#e2503f", "#ff8462"]);
  // Rows of scales behind the head.
  model.paint((x, y, z) => {
    const isBody = x < 4 && x > -9 && z > 18 && z < 34 && Math.abs(y + 0.5) > 2;
    const across = (x + 40 + (Math.floor(z / 4) % 2) * 2) % 4;
    return isBody && ((z % 4 === 0 && across !== 0) || (z % 4 === 1 && across === 0))
      ? "#b8383c"
      : null;
  });
  for (const side of [-1, 1]) {
    blob(model, [6.5, side * 5, 29], [3.4, 1.8, 3.4], "#ffffff");
    blob(model, [7, side * 6.5, 29], [1.5, 0.9, 1.5], "#2f2838");
    // A side fin and a whisker.
    limb(model, [0, side * 6, 23], [-5, side * 9, 19], 2.2, 1.2, gold);
    limb(model, [11, side * 3, 23], [12, side * 7, 20], 0.8, 0.8, gold);
    limb(model, [12, side * 7, 20], [10, side * 8, 13], 0.8, 0.7, gold);
  }
  // Thick lips around an open mouth.
  blob(model, [12, 0, 24], [2, 4, 3.6], "#ffc2a0");
  blob(model, [13.5, 0, 24], [1.5, 2, 1.8], "#8a2f3a");
  shade(model, gold, ["#c98a2c", "#f2b93c", "#ffe28a"], { light: 0.5, shade: -0.1, rough: 0 });
  return model;
}

/** White marble and blue: neck up, both hand-shaped wings open, over a harbour or a tower. */
function lugiaStatue(): VoxelModel {
  const model = plinth(true);
  blob(model, [0, 2, 16], [7.5, 7, 10.5], SKIN);
  limb(model, [0, 2, 22], [0, 0, 36], 4.4, 3.4, SKIN);
  blob(model, [0, -1, 40], [5, 5.6, 4.4], SKIN);
  limb(model, [0, -5, 39], [0, -11, 37.5], 3, 1.6, SKIN);
  for (const side of [-1, 1]) {
    blob(model, [side * 4.5, -4, 7.5], [3, 4.4, 2], SKIN);
    // One broad sheet of wing, cut in three round fingers.
    limb(model, [side * 5, 2, 23], [side * 12, 3, 25], 3, 3, SKIN);
    for (const [x, z] of [
      [12, 37],
      [17, 34],
      [20, 28],
    ] as const) {
      limb(model, [side * 11, 3, 25], [side * x, 4, z], 3, 2, SKIN);
    }
  }
  carved(model, ["#9db0cf", "#e3eaf2", "#ffffff"]);
  const blue: VoxelColor = "#3f66b8";
  model.paint((x, y, z) => {
    const across = Math.abs(x + 0.5);
    return y < 0 && z > 7 && z < 26 && Math.hypot(across / 5.4, (z - 15) / 10.5) < 1
      ? "#7fa8e0"
      : null;
  });
  for (const side of [-1, 1]) {
    // The mask around the eye, swept back in one point.
    blob(model, [side * 4, -3.5, 40.5], [2, 3, 2.2], blue);
    limb(model, [side * 4.4, -2, 41.5], [side * 5.5, 6, 45], 1.6, 0.8, blue);
    const eye = side > 0 ? 5 : -6;
    model.box([eye, -5, 40], [eye, -4, 41], "#ffffff");
  }
  return model;
}

/** Not a tree: Sudowoodo holding its pose, sweating a little. */
function falseTree(): VoxelModel {
  const model = new VoxelModel();
  const bark: VoxelColor = "#ff00fe";
  const leaf: VoxelColor = "#ff00fd";
  limb(model, [-3, 0, 0], [-1.5, 0, 9], 2.6, 2.6, bark);
  limb(model, [3, 0, 0], [1.5, 0, 9], 2.6, 2.6, bark);
  limb(model, [0, 0, 9], [0, 0, 27], 5, 4.4, bark);
  blob(model, [0, 0, 27], [5.6, 5.4, 6], bark);
  limb(model, [0, 0, 32], [1, 0, 37], 1.6, 1.2, bark);
  limb(model, [1, 0, 36], [-2, 0, 40], 1.2, 1.2, bark);
  limb(model, [1, 0, 36], [4, 0, 41], 1.2, 1.2, bark);
  for (const side of [-1, 1]) {
    limb(model, [side * 4, 0, 18], [side * 9, 0, 20], 1.9, 1.7, bark);
    limb(model, [side * 9, 0, 20], [side * 10, 0, 27], 1.7, 1.5, bark);
    for (const [u, v, w] of [
      [0, 0, 32],
      [side * 3, -1, 28.5],
      [-side * 3.2, 1, 29],
    ] as const) {
      blob(model, [side * 10 + u * 0.8, v, w], [2.9, 2.9, 2.9], leaf);
    }
  }
  shade(model, bark, ["#7a5233", "#a5733f", "#cf9d58"], { rough: 0.35, light: 0.4 });
  shade(model, leaf, ["#1f7a45", "#3fae4a", "#94dc5c"], { rough: 0.1 });
  // Belly marks, wide eyes and a mouth that hopes nobody noticed.
  for (const [x, z] of [
    [-3, 14],
    [1, 17],
    [-1, 11],
  ] as const) {
    model.box([x, -5, z], [x + 1, -4, z + 1], "#f0cf7a");
  }
  for (const x of [-4, 2]) {
    model.box([x, -6, 27], [x + 1, -4, 29], "#2f2838");
    model.set(x, -6, 29, "#ffffff");
  }
  model.box([-2, -6, 24], [1, -4, 24], "#5b3a2a");
  model.box([6, -4, 29], [6, -4, 31], "#a8def5");
  return model;
}

const furniture = (sheet: Omit<Prop, "family">): Prop => ({ family: "Mobilier", ...sheet });

export const FURNITURE: readonly Prop[] = [
  furniture({
    id: "puits",
    name: "Puits",
    note: "Le cœur d'un petit village, seau descendu.",
    footprint: [1, 1],
    height: 1.5,
    build: well,
  }),
  furniture({
    id: "fontaine",
    name: "Fontaine",
    note: "Deux vasques pour une grande place, l'eau coule.",
    footprint: [2, 2],
    height: 1.5,
    frames: FOUNTAIN_FRAMES,
    redone: "L'eau tombe, le jet monte et descend, des ronds partent dans le bassin.",
    build: fountain,
  }),
  furniture({
    id: "portique",
    name: "Portique de sanctuaire",
    note: "Johto et Sinnoh. Trois cases de large : un poteau dans chaque case du bord, celle du milieu est libre.",
    footprint: [3, 1],
    height: 3,
    stand: "under",
    redone: "Plus large, pour laisser une vraie case de passage. Oui, un Pokémon passe dessous.",
    build: torii,
  }),
  furniture({
    id: "lampadaire",
    name: "Lampadaire",
    note: "Un globe jaune, pour les villes et les ports.",
    footprint: [1, 1],
    height: 2,
    build: streetLamp,
  }),
  furniture({
    id: "panneau",
    name: "Panneau",
    note: "Celui qu'on lit à l'entrée de chaque route.",
    footprint: [1, 1],
    height: 1.5,
    redone:
      "Trois planches veinées, clouées sur deux rondins, une flèche gravée et un petit toit moussu.",
    build: signpost,
  }),
  furniture({
    id: "banc",
    name: "Banc",
    note: "Un obstacle bas, pour les parcs.",
    footprint: [1, 1],
    height: 0.5,
    build: bench,
  }),
  furniture({
    id: "statue",
    name: "Statue de Taupiqueur",
    note: "Pierre, plaque dorée, air parfaitement sérieux.",
    footprint: [1, 1],
    height: 1.5,
    build: diglettStatue,
  }),
  furniture({
    id: "statue-rhinoferos",
    name: "Statue de Rhinoféros",
    note: "Celle qui garde l'entrée des Arènes depuis Kanto. À mettre par deux.",
    footprint: [1, 1],
    height: 2,
    redone: "Refaite : la corne dorée, le museau large, les pics du dos.",
    build: rhydonStatue,
  }),
  furniture({
    id: "statue-pikachu",
    name: "Statue de Pikachu",
    note: "En bronze, pour la place d'une grande ville.",
    footprint: [1, 1],
    height: 2,
    redone: "Nouvelle statue, tu en voulais d'autres.",
    build: pikachuStatue,
  }),
  furniture({
    id: "statue-ronflex",
    name: "Statue de Ronflex",
    note: "Endormi debout sur son socle. Il bloque le passage, bien sûr.",
    footprint: [1, 1],
    height: 2,
    redone: "Nouvelle statue, tu en voulais d'autres.",
    build: snorlaxStatue,
  }),
  furniture({
    id: "statue-magicarpe",
    name: "Statue de Magicarpe",
    note: "Peint, il jaillit de l'eau : la fierté d'un village de pêcheurs.",
    footprint: [1, 1],
    height: 2,
    redone:
      "Redessinée : peinte au lieu d'être en bronze, de profil, l'œil rond et la couronne se voient.",
    build: magikarpStatue,
  }),
  furniture({
    id: "statue-lugia",
    name: "Statue de Lugia",
    note: "Ailes levées, pour un port ou une tour de Johto.",
    footprint: [1, 1],
    height: 2,
    redone: "Redessinée : marbre blanc et bleu, un vrai long cou et des ailes en forme de main.",
    build: lugiaStatue,
  }),
  furniture({
    id: "faux-arbre",
    name: "Un arbre, vraiment",
    note: "Rien à signaler. Ce n'est pas un Simularbre. À glisser dans une forêt, il ne plie pas au vent.",
    footprint: [1, 1],
    height: 1.5,
    build: falseTree,
  }),
];
