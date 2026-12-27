import { type Vector, type VoxelColor, VoxelModel } from "../voxel-model.js";
import {
  blob,
  boulder,
  grain,
  limb,
  type Prop,
  paintBark,
  type Ramp,
  randomOf,
  shade,
  trunk,
  upwardness,
} from "./kit.js";

const MATTER: VoxelColor = "#ff00ff";
export const WOOD = ["#5a3826", "#8a5a38", "#b9824c", "#dcab6c"] as const;
export const GREYED_WOOD = ["#5b5048", "#83756a", "#a89a88", "#cbbfa8"] as const;
const BARK: Ramp = ["#5a3a30", "#84573c", "#ab7a4c"];
export const IRON: Ramp = ["#39404f", "#59657a", "#8c9bad"];
const PLASTER: Ramp = ["#a9b3c4", "#d5dce4", "#f6f8f6"];
const MOSS = ["#5b9c42", "#8ac04c"] as const;
const DRY_STONE: Ramp = ["#6f6a72", "#9b958f", "#c9c1b0"];

type Planking = readonly [VoxelColor, VoxelColor, VoxelColor, VoxelColor];

/** A sawn plank: grain along its length, a dark underside, a light edge and pale cut ends. */
export function plank(
  model: VoxelModel,
  from: Vector,
  to: Vector,
  along: 0 | 1 | 2,
  seed: number,
  [dark, brown, honey, pale]: Planking = WOOD,
): void {
  for (let x = from[0]; x <= to[0]; x++) {
    for (let y = from[1]; y <= to[1]; y++) {
      for (let z = from[2]; z <= to[2]; z++) {
        const place: Vector = [x, y, z];
        const run = place[along];
        const across = x + y + z - run;
        const vein = grain((run + seed * 7) >> 3, across >> 1, seed);
        const isEnd = run === from[along] || run === to[along];
        const isUnder = along !== 2 && z === from[2] && to[2] > from[2];
        const isEdge = along !== 2 && z === to[2];
        const color = isEnd
          ? pale
          : isUnder || vein < 0.2
            ? vein < 0.1
              ? dark
              : brown
            : isEdge || vein > 0.75
              ? pale
              : honey;
        model.set(x, y, z, color);
      }
    }
  }
}

/** Repaints what looks up and sits in the open, in patches: moss, snow, soot. */
function lay(
  model: VoxelModel,
  colors: readonly [VoxelColor, VoxelColor],
  { share = 0.5, seed = 1, from = 0 } = {},
): void {
  const found = model.positions().filter(([x, y, z]) => {
    const up = z >= from ? upwardness(model, x, y, z) : null;
    return up !== null && up > 0.35 && grain(x >> 2, y >> 2, seed) < share;
  });
  for (const [x, y, z] of found) {
    model.set(x, y, z, grain(x >> 1, y >> 1, seed + 1) > 0.6 ? colors[1] : colors[0]);
  }
}

/** Two posts and two rails that run to the edges of the cell, so that fences join. */
function fence(): VoxelModel {
  const model = new VoxelModel();
  plank(model, [-12, -2, 4], [11, -1, 7], 0, 3);
  plank(model, [-12, -2, 11], [11, -1, 14], 0, 8);
  for (const x of [-9, 6]) {
    plank(model, [x, -3, 0], [x + 3, 0, 17], 2, x + 20, [WOOD[0], WOOD[0], WOOD[1], WOOD[2]]);
    model.box([x, -3, 18], [x + 3, 0, 18], WOOD[3]);
    model.box([x + 1, -2, 19], [x + 2, -1, 19], WOOD[3]);
    for (const z of [5, 12]) {
      model.box([x + 1, -4, z], [x + 2, -4, z + 1], IRON[0]);
    }
  }
  return model;
}

/** The same fence turning a corner: its rails leave towards two edges of the cell. */
function fenceCorner(): VoxelModel {
  const model = new VoxelModel();
  for (const z of [4, 11]) {
    plank(model, [-12, -2, z], [1, -1, z + 3], 0, z);
    plank(model, [-2, -12, z], [-1, 1, z + 3], 1, z + 2);
  }
  plank(model, [-4, -4, 0], [1, 1, 20], 2, 31, [WOOD[0], WOOD[0], WOOD[1], WOOD[2]]);
  model.box([-4, -4, 21], [1, 1, 21], WOOD[3]);
  model.box([-3, -3, 22], [0, 0, 22], WOOD[3]);
  for (const z of [5, 12]) {
    model.box([-2, -5, z], [-1, -5, z + 1], IRON[0]);
    model.box([-5, -2, z], [-5, -1, z + 1], IRON[0]);
  }
  return model;
}

/** Boards across the walk, a mooring post on each side: piers join along x. */
function pier(): VoxelModel {
  const model = new VoxelModel();
  for (const y of [-9, 7]) {
    model.box([-12, y, 0], [11, y + 1, 0], WOOD[0]);
  }
  for (let part = 0; part < 4; part++) {
    const x = -12 + part * 6;
    const short = part % 3;
    model.box([x, -11, 0], [x + 5, 10, 0], WOOD[0]);
    plank(
      model,
      [x, -11 + (short === 1 ? 1 : 0), 1],
      [x + 4, 10 - (short === 2 ? 1 : 0), 2],
      1,
      part + 12,
    );
    for (const y of [-8, 7]) {
      model.box([x + 2, y, 2], [x + 2, y, 2], IRON[0]);
    }
  }
  for (const y of [-10.5, 10.5]) {
    limb(model, [0, y, 0], [0, y, 10], 2.4, 2.2, MATTER);
    blob(model, [0, y, 11.5], [2.4, 2.4, 0.9], WOOD[3]);
  }
  paintBark(model, MATTER, BARK, 3);
  for (const y of [-10.5, 10.5]) {
    blob(model, [0, y, 7], [3.2, 3.2, 1.3], "#f0dcae", 3);
  }
  return model;
}

/** Two old stones, the tall one leaning a little, rings cut in it by somebody nobody remembers. */
function standingStones(): VoxelModel {
  const model = new VoxelModel();
  const old: Ramp = ["#6d7183", "#969cab", "#c3c9cc"];
  boulder(model, [-2, 2], [9, 8, 41], old, { seed: 27, sides: 6, slope: 0.22, top: 0.6 });
  boulder(model, [7, -7], [4, 3.6, 13], old, { seed: 5, sides: 5, slope: 0.3, top: 0.6 });
  // One face split flat, then cut: rings around a hollow, and a line down to the ground.
  const flat = -3;
  for (const [x, y, z] of model.positions()) {
    if (y < flat && x < 6 && z > 6) {
      model.remove(x, y, z);
    }
  }
  for (const [x, y, z] of model.positions()) {
    if (y !== flat || x > 5 || z < 7) {
      continue;
    }
    const far = Math.hypot(x + 2, z - 23);
    const isCut = far < 1.5 || Math.abs(far - 4.2) < 0.8 || (x === -2 && z < 19 && z > 9);
    model.set(x, y, z, isCut ? "#3d4258" : grain(x >> 2, z >> 2, 3) > 0.6 ? old[2] : "#b1b7c0");
  }
  lay(model, MOSS, { share: 0.6, seed: 3, from: 6 });
  for (const [x, y] of [
    [-9, -3],
    [2, -5],
    [-5, 8],
  ] as const) {
    blob(model, [x, y, 0.5], [3, 2.4, 1.8], MOSS[0]);
  }
  return model;
}

/** Flat stones laid without mortar: four uneven courses under a row of standing ones. */
function dryWall(): VoxelModel {
  const model = new VoxelModel();
  const lay4 = (row: number, bottom: number, tall: number, deep: number): void => {
    let x = -12;
    let rank = 0;
    while (x <= 11) {
      const wide = 4 + Math.floor(grain(row, rank, 5) * 5);
      const end = 11 - (x + wide - 1) < 3 ? 11 : x + wide - 1;
      const out = grain(rank, row, 8) > 0.55 ? 1 : 0;
      const tone = grain(row, rank, 12);
      const color = tone < 0.25 ? "#857d80" : tone > 0.7 ? "#b5ab9c" : DRY_STONE[1];
      model.box([x, -deep - out, bottom], [end, deep - 1 + out, bottom + tall - 1], color);
      model.box(
        [x, -deep - out, bottom + tall - 1],
        [end, deep - 1 + out, bottom + tall - 1],
        DRY_STONE[2],
      );
      // The joint on its right, sunk in the shade.
      if (end < 11) {
        model.box([end, -deep + 1, bottom], [end, deep - 2, bottom + tall - 1], DRY_STONE[0]);
        for (const y of [-deep - 1, -deep, deep - 1, deep]) {
          for (let z = bottom; z < bottom + tall; z++) {
            model.remove(end, y, z);
          }
        }
      }
      x = end + 1;
      rank++;
    }
  };
  lay4(0, 0, 4, 6);
  lay4(1, 4, 3, 5);
  lay4(2, 7, 3, 5);
  lay4(3, 10, 4, 4);
  lay(model, MOSS, { share: 0.3, seed: 6, from: 9 });
  return model;
}

/** Growth rings, light and dark, with a crack that runs to the heart. */
function ringColor(far: number, angle: number): VoxelColor {
  return Math.abs(angle - 0.6) < 0.12 && far > 1.5
    ? "#8a5a38"
    : Math.floor(far) % 3 === 2
      ? "#c98f55"
      : "#ecc787";
}

function stump(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 11, 6.8, MATTER, { roots: 0 });
  for (let root = 0; root < 5; root++) {
    const angle = 0.5 + root * 1.26;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 4, v * 4, 4.5], [u * 10, v * 10, 0.5], 3.2, 1.5, MATTER);
  }
  for (const [x, y, z] of model.positions()) {
    if (z > 11) {
      model.remove(x, y, z);
    }
  }
  paintBark(model, MATTER, BARK, 4);
  for (const [x, y, z] of model.positions()) {
    const far = Math.hypot(x + 0.5, y + 0.5);
    if (z === 11 && far < 5.8) {
      model.set(x, y, z, ringColor(far, Math.atan2(y + 0.5, x + 0.5)));
    }
  }
  // Shelves of mushroom on its flank, and a shoot that does not give up.
  for (const [x, y, z, wide] of [
    [-5, -7, 4, 3.4],
    [-2, -8, 7, 2.6],
  ] as const) {
    blob(model, [x, y, z], [wide, wide, 1], "#f2dfb8");
    blob(model, [x, y, z + 1], [wide, wide, 1], "#e08a4a");
  }
  limb(model, [5, 3, 10], [6, 3, 17], 0.6, 0.6, "#5fae45");
  blob(model, [8, 3, 17], [2.6, 1.6, 1.1], "#8ad052");
  blob(model, [4, 3, 18.5], [2.4, 1.6, 1.1], "#6fbf4a");
  return model;
}

function fallenLog(): VoxelModel {
  const model = new VoxelModel();
  const radius = 8;
  for (let x = -22; x <= 21; x++) {
    const bend = 0.6 * Math.sin(x / 9);
    for (let y = -9; y <= 9; y++) {
      for (let z = 0; z <= 17; z++) {
        const [v, w] = [y + 0.5 - bend, z + 0.5 - 7.8];
        const far = Math.hypot(v, w);
        if (far > radius) {
          continue;
        }
        const strip = Math.floor(((Math.atan2(w, v) + Math.PI) * 13) / Math.PI);
        const tone = grain(strip, x >> 3, 5);
        const isOpen = x < -14 || x > 14;
        const isEnd = x === -22 || x === 21;
        if (isOpen && far < 4.6) {
          // Hollow at both ends.
          continue;
        }
        const bark = tone < 0.28 ? BARK[0] : tone > 0.75 ? BARK[2] : BARK[1];
        model.set(x, y, z, isEnd || far < 5.4 ? (far > 7 ? BARK[0] : "#dcab6c") : bark);
      }
    }
  }
  limb(model, [9, -3, 13], [12, -6, 21], 2.4, 1.9, BARK[1]);
  blob(model, [12.2, -6.2, 21.8], [1.8, 1.8, 0.8], "#ecc787");
  lay(model, MOSS, { share: 0.55, seed: 9, from: 11 });
  for (const [x, wide] of [
    [-9, 3],
    [-4, 2.2],
  ] as const) {
    limb(model, [x, -8, 7], [x, -8, 10], 0.9, 0.9, "#f2dfb8");
    blob(model, [x, -8, 11], [wide, wide, 1.8], "#d6504a");
  }
  return model;
}

/** Rolled straw lying on its side: the spiral shows at both ends, two ropes hold it. */
function hayBale(): VoxelModel {
  const model = new VoxelModel();
  for (let y = -9; y <= 8; y++) {
    for (let x = -12; x <= 11; x++) {
      for (let z = 0; z <= 22; z++) {
        const [u, w] = [x + 0.5, z + 0.5 - 10.6];
        const far = Math.hypot(u, w);
        if (far > 11) {
          continue;
        }
        const angle = (Math.atan2(w, u) + Math.PI) / (2 * Math.PI);
        const isFace = y === -9 || y === 8;
        const turn = (far / 3.4 + angle) % 1;
        const strand = grain(Math.floor(angle * 34), y >> 2, 7);
        const isRope = !isFace && (y === -5 || y === 4) && far > 10;
        const color = isRope
          ? "#a8462f"
          : isFace
            ? turn < 0.34
              ? "#b57a2c"
              : turn > 0.8
                ? "#ffe28a"
                : "#edbd4f"
            : strand < 0.25
              ? "#c98f35"
              : strand > 0.7
                ? "#ffe28a"
                : "#edbd4f";
        model.set(x, y, z, color);
      }
    }
  }
  // Loose straw at the foot.
  for (const [x, y] of [
    [-11, -10],
    [-6, -11],
    [3, -11],
    [9, -10],
    [10, 9],
  ] as const) {
    model.box([x - 2, y, 0], [x + 1, y, 0], "#edbd4f");
  }
  return model;
}

/** The low wall around a battlefield, thick at the foot and painted like a Ball. No order, no type. */
function arenaBarrier(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 0; z <= 16; z++) {
    // A wide foot, a straight body, a padded top.
    const half = z < 3 ? 7 : z < 6 ? 6 : z < 15 ? 5 : z === 15 ? 4 : 3;
    const color = z < 3 ? IRON[0] : z < 8 ? "#f4f2ec" : z < 10 ? "#2f3242" : "#e2453c";
    model.box([-12, -half, z], [11, half - 1, z], z > 14 ? "#ff7d62" : color);
  }
  for (const side of [-1, 1]) {
    for (let x = -5; x <= 4; x++) {
      for (let z = 4; z <= 13; z++) {
        const far = Math.hypot(x + 0.5, z - 8.5);
        const y = side < 0 ? -6 : 5;
        if (far < 4.8) {
          model.set(x, y, z, far < 3 ? "#ffffff" : "#2f3242");
        }
        if (far < 2) {
          model.set(x, y + side, z, "#ffffff");
        }
      }
    }
  }
  return model;
}

/** One big drum on a yoke, aimed up: its lens faces the sky, so it never falls in the shade. */
function floodlight(): VoxelModel {
  const model = new VoxelModel();
  model.box([-11, -7, 0], [10, 6, 2], IRON[0]);
  model.box([-10, -6, 3], [9, 5, 3], IRON[2]);
  for (const side of [-1, 1]) {
    limb(model, [side * 10, 0, 4], [side * 10, 0, 15], 1.7, 1.7, IRON[1]);
    blob(model, [side * 10.5, 0, 15], [1.6, 2.8, 2.8], "#e2453c");
  }
  const [lean, rise] = [-0.5, 0.866];
  for (let x = -9; x <= 8; x++) {
    for (let y = -16; y <= 16; y++) {
      for (let z = 4; z <= 32; z++) {
        const [u, v, w] = [x + 0.5, y + 0.5, z - 15];
        const along = v * lean + w * rise;
        const far = Math.hypot(u, v * rise - w * lean);
        const reach = along < -4 ? 8.6 + (along + 4) * 0.7 : 8.6;
        if (along < -10 || along > 8 || far > reach) {
          continue;
        }
        const isLens = along > 5;
        if (isLens && far < 7 && along > 6.4) {
          // The lens is sunk in its rim.
          continue;
        }
        const glow = far < 3 ? "#ffffff" : far < 5.4 ? "#fff3a6" : "#ffd44f";
        const isFin = Math.floor(along + 20) % 3 === 0;
        model.set(
          x,
          y,
          z,
          isLens ? (far < 7 ? glow : IRON[2]) : isFin && along < 3 ? IRON[0] : IRON[1],
        );
      }
    }
  }
  return model;
}

/** A tipping cart full of ore on a piece of track, so that carts line up along x. */
function mineCart(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-10, -2, 6]) {
    plank(model, [x, -10, 0], [x + 3, 9, 1], 1, x + 30, GREYED_WOOD);
  }
  for (const y of [-7, 5]) {
    model.box([-12, y, 2], [11, y + 1, 2], IRON[0]);
    model.box([-12, y, 3], [11, y + 1, 3], IRON[2]);
  }
  for (const x of [-6, 5]) {
    for (const y of [-7, 6]) {
      for (let u = -3; u <= 3; u++) {
        for (let w = -3; w <= 3; w++) {
          if (Math.hypot(u, w) <= 3.3) {
            model.set(x + u, y, 7 + w, Math.hypot(u, w) < 1.3 ? IRON[2] : IRON[0]);
          }
        }
      }
    }
  }
  for (let z = 8; z <= 19; z++) {
    const flare = Math.round((z - 8) * 0.28);
    const [wide, deep] = [8 + flare, 5 + flare];
    const isRim = z >= 18;
    for (let x = -wide; x < wide; x++) {
      for (let y = -deep; y < deep; y++) {
        const isWall = x === -wide || x === wide - 1 || y === -deep || y === deep - 1;
        const isBand = Math.abs(x + 0.5) > wide - 2.5 || Math.abs(x + 0.5) < 1;
        const rust = grain(x >> 1, z >> 1, 3) > 0.82;
        const color = isRim ? IRON[2] : isBand ? IRON[0] : rust ? "#a8623f" : "#6d7f96";
        if (isWall || z < 16) {
          model.set(x, y, z, color);
        }
      }
    }
  }
  const ore: Ramp = ["#4a3f52", "#6e5e70", "#9b8a94"];
  for (const [x, y, size, height] of [
    [-5, 1, 4.5, 5],
    [4, -2, 5, 6],
    [0, 4, 3.5, 4],
    [-1, -3, 3.5, 4],
    [6, 3, 3, 4],
  ] as const) {
    blob(model, [x, y, 16], [size, size, height], MATTER, 3);
  }
  shade(model, MATTER, ore, { rough: 0.9, light: 0.5, shade: 0.05 });
  for (const [x, y, z] of [
    [-6, 0, 20.5],
    [5, -4, 21],
    [2, 1, 21.5],
    [-2, -4, 19.5],
  ] as const) {
    blob(model, [x, y, z], [1.5, 1.5, 1.7], "#ffc84a");
  }
  return model;
}

/** Pit props: a post in each outer cell, a beam that sags, a lantern in the middle. */
function pitProps(): VoxelModel {
  const model = new VoxelModel();
  for (const side of [-1, 1]) {
    limb(model, [side * 27, 0, 0], [side * 25.5, 0, 46], 3.6, 3.2, MATTER);
    limb(model, [side * 25.5, 0, 33], [side * 15, 0, 46], 1.9, 1.9, MATTER);
    // A sleeper under each post, an iron collar above.
    plank(model, [side * 27 - 6, -6, 0], [side * 27 + 5, 5, 2], 0, side + 70, GREYED_WOOD);
    blob(model, [side * 27, 0, 8], [4.4, 4.4, 1.4], IRON[0], 4);
  }
  paintBark(model, MATTER, BARK, 7);
  for (let part = -36; part < 36; part += 24) {
    plank(model, [part, -3, 46], [part + 23, 2, 51], 0, part + 50);
  }
  for (const x of [-30, -23, 22, 29]) {
    model.box([x, -4, 45], [x + 1, 3, 52], IRON[0]);
  }
  // Boards that hold the roof, one split.
  for (const [x, y] of [
    [-19, -8],
    [-5, -7],
    [9, -9],
  ] as const) {
    plank(model, [x, y, 52], [x + 6, y + 16, 53], 1, x + 40, GREYED_WOOD);
  }
  model.box([0, 0, 42], [0, 0, 45], IRON[0]);
  model.box([-3, -3, 41], [3, 3, 42], IRON[1]);
  model.box([-2, -2, 35], [2, 2, 40], "#ffd75e");
  model.box([-1, -3, 36], [1, 3, 39], "#fff6c8");
  model.box([-3, -1, 36], [3, 1, 39], "#fff6c8");
  for (const [x, y] of [
    [-3, -3],
    [3, -3],
    [-3, 3],
    [3, 3],
  ] as const) {
    model.box([x, y, 34], [x, y, 41], IRON[0]);
  }
  model.box([-3, -3, 33], [3, 3, 34], IRON[1]);
  return model;
}

/** Boards in a frame, one across. */
function crate(
  model: VoxelModel,
  [left, front, bottom]: Vector,
  size: number,
  seed: number,
  wood: Planking = WOOD,
): void {
  const last = size - 1;
  for (let u = 0; u < size; u++) {
    for (let v = 0; v < size; v++) {
      const isFrame = u < 2 || v < 2 || u > last - 2 || v > last - 2;
      const isBrace = Math.abs(u - v) < 2;
      const board = Math.floor(v / 3);
      const vein = grain(u >> 2, board, seed);
      const color = isFrame
        ? u === 0 || v === last
          ? wood[3]
          : wood[2]
        : isBrace
          ? wood[2]
          : v % 3 === 0
            ? wood[0]
            : vein > 0.6
              ? "#a26d40"
              : wood[1];
      model.set(left + u, front, bottom + v, color);
      model.set(left + u, front + last, bottom + v, color);
      model.set(left, front + u, bottom + v, color);
      model.set(left + last, front + u, bottom + v, color);
      const lid = isFrame ? wood[3] : v % 4 === 0 ? wood[1] : wood[2];
      model.set(left + u, front + v, bottom + last, lid);
      model.set(left + u, front + v, bottom, wood[0]);
    }
  }
}

function crates(): VoxelModel {
  const model = new VoxelModel();
  crate(model, [-11, -5, 0], 16, 3);
  crate(model, [1, -11, 0], 10, 8, ["#6a4a34", "#9c7146", "#c99a5e", "#efca8c"]);
  crate(model, [-9, -2, 16], 11, 5, ["#6a4a34", "#9c7146", "#c99a5e", "#efca8c"]);
  // A canvas sack leans on them.
  blob(model, [8, 5, 6], [4, 5, 7], MATTER, 2.6);
  shade(model, MATTER, ["#a88c62", "#d2b684", "#f0dcae"], { rough: 0.4 });
  model.box([6, 3, 12], [9, 6, 12], "#a8462f");
  blob(model, [8, 5, 14], [2.4, 2.8, 1.6], "#e2c894");
  return model;
}

const SCREEN_FRAMES = 6;

/** The wall computer of a hideout or a laboratory: a wave runs over its screen. */
function computer(frame: number): VoxelModel {
  const model = new VoxelModel();
  model.box([-12, 0, 0], [11, 10, 2], IRON[0]);
  model.box([-11, 1, 3], [10, 10, 37], PLASTER[1]);
  model.box([-11, 1, 38], [10, 10, 38], PLASTER[2]);
  model.box([-11, 1, 3], [-11, 10, 37], PLASTER[0]);
  model.box([10, 1, 3], [10, 10, 37], PLASTER[0]);
  // The screen, sunk in a dark frame.
  model.box([-9, 0, 18], [8, 0, 35], IRON[0]);
  for (let x = -8; x <= 7; x++) {
    const wave =
      27 + Math.round(4.5 * Math.sin(((x + 8) / 8 - (frame * 2) / SCREEN_FRAMES) * Math.PI));
    for (let z = 19; z <= 34; z++) {
      const isWave = Math.abs(z - wave) <= 1;
      const isGrid = (x + 8) % 5 === 0 || (z - 19) % 5 === 0;
      model.set(x, 0, z, isWave ? "#b8ffd0" : isGrid ? "#1f6a78" : "#134454");
    }
  }
  // The desk leans forward, its keys in rows.
  for (let y = -9; y <= 0; y++) {
    const top = 11 + Math.round((y + 9) * 0.45);
    model.box([-11, y, y < -6 ? 8 : 3], [10, y, top - 1], y === -9 ? PLASTER[2] : PLASTER[0]);
    for (let x = -11; x <= 10; x++) {
      const isKey = x > -10 && x < 4 && y > -8 && y < -1 && (x + 11) % 3 !== 0 && y % 2 === 0;
      const isPad = x > 4 && x < 9 && y > -8 && y < -2;
      model.set(x, y, top, isKey ? "#3f5673" : isPad ? "#e2503f" : PLASTER[2]);
    }
  }
  // Lamps that take turns.
  for (let lamp = 0; lamp < 6; lamp++) {
    const isLit = (lamp + frame) % 3 === 0;
    const x = -9 + lamp * 3;
    model.box([x, 0, 15], [x + 1, 0, 16], isLit ? "#ffd75e" : "#5a6d80");
  }
  for (const side of [-12, 11]) {
    for (let z = 6; z < 34; z += 3) {
      model.box([side, 3, z], [side, 8, z], IRON[1]);
    }
  }
  return model;
}

const TANK_FRAMES = 6;

/** A square glass tank of something green that bubbles, empty for now. Flat panes: round bubbles. */
function tank(frame: number): VoxelModel {
  const model = new VoxelModel();
  // Across the pane, height at the start, radius.
  const bubbles = [
    [-4, 2, 2.3],
    [3, 9, 1],
    [1, 15, 2.9],
    [-5, 21, 1],
    [5, 27, 1.5],
  ] as const;
  const [bottom, top] = [7, 39];
  const surface = 35;
  const span = surface - bottom + 6;
  const liquid = (across: number, z: number): VoxelColor => {
    if (z >= surface) {
      return z === surface ? "#d6ffe2" : "#a9d3d8";
    }
    for (const [at, start, radius] of bubbles) {
      const height = Math.round(bottom - 3 + ((start + (frame * span) / TANK_FRAMES) % span));
      // Whole discs centred on a voxel: a ring this small would look broken.
      if (Math.hypot(across - at, z - height) <= radius) {
        return "#b4ffd0";
      }
    }
    return z < 16 ? "#2f9c86" : z < 26 ? "#3db08d" : "#4fc597";
  };
  for (let z = bottom; z <= top; z++) {
    for (let x = -9; x <= 8; x++) {
      for (let y = -9; y <= 8; y++) {
        const isSide = x === -9 || x === 8;
        const isFront = y === -9 || y === 8;
        const isPost = Math.abs(x + 0.5) > 7 && Math.abs(y + 0.5) > 7;
        if (isPost) {
          model.set(x, y, z, IRON[1]);
        } else if (isSide || isFront) {
          model.set(x, y, z, liquid(isSide ? y : x, z));
        }
      }
    }
  }
  model.box([-11, -11, 0], [10, 10, 2], IRON[0]);
  model.box([-10, -10, 3], [9, 9, 5], IRON[1]);
  model.box([-10, -10, 6], [9, 9, 6], IRON[2]);
  model.box([-10, -10, top + 1], [9, 9, top + 3], IRON[1]);
  model.box([-10, -10, top + 4], [9, 9, top + 4], IRON[2]);
  blob(model, [0, 0, top + 6], [5, 5, 2.4], IRON[1], 4);
  // A gauge at the front, and the pipe that feeds it.
  model.box([-3, -12, 2], [2, -11, 5], IRON[0]);
  model.box([-2, -12, 3], [frame % 2 === 0 ? 0 : 1, -12, 4], "#ffd75e");
  limb(model, [0, 0, top + 7], [0, 10.4, top + 7], 1.2, 1.2, "#c8743f");
  limb(model, [0, 10.4, top + 7], [0, 10.4, 1], 1.2, 1.2, "#c8743f");
  return model;
}

/** A rounded headstone, a Ball carved in it, flowers somebody still brings. */
function grave(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -5, 0], [9, 6, 2], "#767c90");
  model.box([-10, -5, 3], [9, 6, 3], "#a3a9b8");
  model.box([-10, -5, 4], [-10, 6, 4], "#a3a9b8");
  for (let x = -8; x <= 7; x++) {
    for (let z = 4; z <= 27; z++) {
      const isIn = z <= 19 || Math.hypot(x + 0.5, z - 19) <= 8;
      if (!isIn) {
        continue;
      }
      const isEdge = Math.abs(x + 0.5) > 6.6 || (z > 19 && Math.hypot(x + 0.5, z - 19) > 6.6);
      const tone = grain(x >> 2, z >> 2, 5);
      const face = isEdge ? "#c9cdd4" : tone > 0.7 ? "#a3a9b8" : "#9197aa";
      model.box([x, 0, z], [x, 4, z], "#858ba0");
      model.set(x, 0, z, face);
      model.set(x, 4, z, face);
      const far = Math.hypot(x + 0.5, z - 18.5);
      const isRing = far < 4.8 && far > 3.6;
      if (isRing || far < 1.3 || (far < 4 && z === 18)) {
        model.set(x, 0, z, "#5b617a");
      }
      if (z < 11 && z > 6 && z % 2 === 1 && Math.abs(x + 0.5) < 5) {
        model.set(x, 0, z, "#5b617a");
      }
    }
  }
  for (const [x, z] of [
    [-8, 4],
    [-8, 12],
    [4, 20],
  ] as const) {
    blob(model, [x + 1, 0.5, z + 1], [2.4, 1.2, 2.2], MOSS[0]);
    model.box([x, -1, z + 1], [x + 1, -1, z + 2], MOSS[1]);
  }
  const petals = ["#ff8fb0", "#ffffff", "#ffd75e"] as const;
  for (const [rank, x] of [-6, -3, 3, 6].entries()) {
    limb(model, [x, -3, 4], [x, -3, 7], 0.7, 0.7, "#3f9a45");
    blob(model, [x, -3, 8.5], [1.8, 1.8, 1.5], petals[rank % 3] ?? "#ffffff");
  }
  return model;
}

/** Red and white, a cage and a lamp on top: the edge of the swimming area. */
function buoy(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 0; z < 8; z++) {
    const radius = [8.4, 9.6, 10.2, 10.4, 10.2, 9.6, 8.4, 6.6][z] ?? 6;
    for (let x = -11; x < 11; x++) {
      for (let y = -11; y < 11; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (far <= radius) {
          const slice = Math.floor(((Math.atan2(y + 0.5, x + 0.5) + Math.PI) * 4) / Math.PI);
          const isWhite = slice % 2 === 0;
          const tone = z < 2 ? 0 : z > 5 ? 2 : 1;
          model.set(
            x,
            y,
            z,
            isWhite
              ? (["#b9c4d4", "#e8ecee", "#ffffff"] as const)[tone]
              : (["#a83038", "#e04a3f", "#ff7a5c"] as const)[tone],
          );
        }
      }
    }
  }
  for (const [x, y] of [
    [-5, -5],
    [4, -5],
    [-5, 4],
    [4, 4],
  ] as const) {
    limb(model, [x + 0.5, y + 0.5, 7], [x * 0.5 + 0.5, y * 0.5 + 0.5, 23], 0.9, 0.9, IRON[1]);
  }
  blob(model, [0, 0, 15], [4.8, 4.8, 0.8], IRON[2]);
  blob(model, [0, 0, 23.5], [4.6, 4.6, 1], IRON[0]);
  blob(model, [0, 0, 27], [3, 3, 3.4], "#ffd75e");
  blob(model, [-0.6, -0.6, 27.6], [2, 2, 2.4], "#fff6c8");
  blob(model, [0, 0, 30.5], [3, 3, 1], IRON[0]);
  return model;
}

/** Four notched pads flat on the water and one open flower. */
function waterLilies(): VoxelModel {
  const model = new VoxelModel();
  for (const [cx, cy, radius, notch] of [
    [-5, 5, 6, 0.4],
    [6, -4, 5.5, 2.4],
    [-6, -7, 4.2, -1],
    [8, 7.5, 3.6, -2.4],
  ] as const) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
        const [u, v] = [x + 0.5 - cx, y + 0.5 - cy];
        const far = Math.hypot(u, v);
        const angle = Math.atan2(v, u);
        const gap = Math.abs(Math.atan2(Math.sin(angle - notch), Math.cos(angle - notch)));
        if (far > radius || (gap < 0.32 && far > 1)) {
          continue;
        }
        const isEdge = far > radius - 1.1;
        const isVein = Math.floor((angle + Math.PI) * 2.55) % 4 === 0 && far > 1.5;
        model.set(x, y, 0, isEdge ? "#a2d95a" : isVein ? "#3f9a4c" : "#5dba50");
      }
    }
  }
  const [fx, fy] = [-5, 5];
  for (let petal = 0; petal < 8; petal++) {
    const angle = (petal * Math.PI) / 4;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [fx + u, fy + v, 1.5], [fx + u * 4, fy + v * 4, 3.5], 1.2, 0.8, "#ff9fc4");
    limb(
      model,
      [fx + u * 0.6, fy + v * 0.6, 3],
      [fx + u * 1.8, fy + v * 1.8, 6.5],
      1,
      0.7,
      "#ffd9e8",
    );
  }
  blob(model, [fx, fy, 5.5], [2, 2, 2.4], "#ffd75e");
  return model;
}

/** A clinker-built rowing boat, its bow raised, two benches and the oars laid in. */
function rowingBoat(): VoxelModel {
  const model = new VoxelModel();
  const halfAt = (x: number, z: number): number => {
    const along = (x + 0.5) / 23.5;
    const end = along > 0 ? along ** 2.6 : Math.abs(along) ** 5 * 0.55;
    return Math.max(0, 10.5 * (1 - end)) * (0.62 + 0.38 * Math.min(1, z / 7));
  };
  const rimAt = (x: number): number => 10 + Math.round(5 * Math.max(0, (x + 0.5) / 23.5) ** 2.5);
  for (let x = -23; x <= 23; x++) {
    const rim = rimAt(x);
    for (let z = 0; z <= rim; z++) {
      const half = halfAt(x, z);
      for (let y = -11; y <= 10; y++) {
        const off = Math.abs(y + 0.5);
        if (off > half) {
          continue;
        }
        const isShell = off > half - 1.8 || z < 2 || x === -23 || halfAt(x + 2, z) < off;
        if (!isShell) {
          continue;
        }
        const isInside = off <= half - 1;
        const board = z % 3;
        const vein = grain(x >> 2, z, 4);
        const hull =
          z >= rim - 1
            ? "#f4efe0"
            : z > rim - 5
              ? board === 0
                ? "#2f6d9c"
                : "#3f8cc0"
              : board === 0
                ? WOOD[0]
                : vein > 0.7
                  ? WOOD[2]
                  : WOOD[1];
        model.set(x, y, z, isInside && z < rim - 1 ? (vein > 0.5 ? WOOD[2] : WOOD[1]) : hull);
      }
    }
  }
  for (const x of [-15, 0]) {
    const half = Math.floor(halfAt(x, 7)) - 1;
    plank(model, [x, -half, 7], [x + 4, half - 1, 8], 1, x + 30);
  }
  for (const y of [-3, 3]) {
    limb(model, [-19, y, 10.5], [10, y * 1.3, 10.5], 0.8, 0.8, WOOD[3]);
    blob(model, [13, y * 1.3, 10.5], [4.5, 1.8, 0.9], "#e2503f");
  }
  return model;
}

/** Baskets of Berries under a striped awning. The seller is late. */
function marketStall(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-22, 20]) {
    plank(model, [x, -9, 0], [x + 1, -8, 33], 2, x + 40);
    plank(model, [x, 8, 0], [x + 1, 9, 40], 2, x + 60);
  }
  for (let part = 0; part < 6; part++) {
    const x = -20 + part * 7;
    plank(model, [x, -7, 1], [Math.min(19, x + 6), -6, 12], 2, part + 3);
  }
  plank(model, [-22, -10, 13], [21, 6, 14], 0, 5);
  const fruits = [
    ["#e2503f", "#ff8f6a"],
    ["#4d7fd8", "#8fb8ff"],
    ["#f2b632", "#ffe28a"],
    ["#e87bb0", "#ffc0dc"],
  ] as const;
  for (const [rank, [dark, light]] of fruits.entries()) {
    const x = -20 + rank * 10;
    model.box([x, -8, 15], [x + 8, 3, 17], WOOD[1]);
    model.box([x, -8, 18], [x + 8, 3, 18], WOOD[2]);
    model.box([x + 1, -7, 17], [x + 7, 2, 18], WOOD[0]);
    for (let u = 0; u < 2; u++) {
      for (let v = 0; v < 3; v++) {
        const [fx, fy] = [x + 2.7 + u * 3.7, -5 + v * 3.6];
        const height = 19.5 + grain(u, v, rank) * 1.2;
        blob(model, [fx, fy, height], [2.1, 2.1, 2.1], dark);
        blob(model, [fx - 0.5, fy - 0.5, height + 1], [1.3, 1.3, 1.2], light);
      }
    }
  }
  for (let x = -24; x <= 23; x++) {
    const isRed = Math.floor((x + 24) / 6) % 2 === 0;
    const [dark, base, light] = isRed
      ? (["#a8303a", "#dc4a40", "#f5705a"] as const)
      : (["#cbb9a0", "#f4ead2", "#fffaf0"] as const);
    for (let y = -13; y <= 10; y++) {
      const z = 34 + Math.round((y + 13) * 0.32);
      model.set(x, y, z, base);
      model.set(x, y, z + 1, y % 8 === 0 ? base : light);
    }
    // The valance, scalloped.
    const drop = Math.abs(((x + 24) % 6) - 2.5) < 2 ? 5 : 3;
    model.box([x, -13, 34 - drop], [x, -13, 34], base);
    model.set(x, -13, 34 - drop, dark);
  }
  return model;
}

/** Ribs turned to the light one after the other, white spines on their edge. */
function cactusStem(
  model: VoxelModel,
  [cx, cy]: readonly [number, number],
  [bottom, top]: readonly [number, number],
  radius: number,
): void {
  for (let z = bottom; z <= top; z++) {
    const cap = top - z;
    const reach = cap < radius ? Math.sqrt(radius ** 2 - (radius - cap - 0.5) ** 2) : radius;
    for (let x = Math.floor(cx - radius - 1); x <= cx + radius + 1; x++) {
      for (let y = Math.floor(cy - radius - 1); y <= cy + radius + 1; y++) {
        const [u, v] = [x + 0.5 - cx, y + 0.5 - cy];
        const wave = Math.cos(Math.atan2(v, u) * 8);
        const far = Math.hypot(u, v);
        if (far > reach + wave * 0.45) {
          continue;
        }
        const isSpine = wave > 0.75 && z % 5 === 2 && far > reach - 0.6;
        const color = isSpine
          ? "#fff6d8"
          : cap < 2
            ? "#9ad65a"
            : wave > 0.15
              ? "#4fae52"
              : "#257a4a";
        model.set(x, y, z, color);
      }
    }
  }
}

function cactus(): VoxelModel {
  const model = new VoxelModel();
  cactusStem(model, [0, 0], [0, 38], 5);
  for (const [side, low, high] of [
    [-1, 13, 28],
    [1, 18, 34],
  ] as const) {
    limb(model, [side * 4, 0, low], [side * 8.5, 0, low + 1.5], 2.6, 2.8, "#3a9450");
    cactusStem(model, [side * 8.7, 0], [low, high], 2.9);
  }
  for (const [x, y, z] of [
    [0, 0, 39.5],
    [8.7, 0, 35],
  ] as const) {
    blob(model, [x, y, z], [2.8, 2.8, 1.5], "#ff6f9c");
    blob(model, [x, y, z + 1], [1.2, 1.2, 1.2], "#ffd75e");
  }
  cactusStem(model, [-5, -7], [0, 7], 3.8);
  blob(model, [-5, -7, 8.3], [1.6, 1.6, 1.2], "#ffd75e");
  return model;
}

/** A broad slate crag: the snow lies on what is flat, the steep sides stay bare. */
function snowyRock(): VoxelModel {
  const model = new VoxelModel();
  const stone: Ramp = ["#454a68", "#666d8c", "#8d97b4"];
  boulder(model, [-1, 2], [11, 9.5, 23], stone, { seed: 65, sides: 7, slope: 0.6 });
  boulder(model, [5, -6], [6.5, 5.5, 11], stone, { seed: 19, sides: 5, slope: 0.6 });
  boulder(model, [-7, -7], [4.5, 4, 6], stone, { seed: 8, sides: 5, slope: 0.6 });
  const caught = model
    .positions()
    .filter(([x, y, z]) => (upwardness(model, x, y, z) ?? 0) > 0.3 && !model.has(x, y, z + 1));
  for (const [x, y, z] of caught) {
    model.box([x, y, z], [x, y, z + 2], z % 5 === 0 ? "#dcecfb" : "#ffffff");
  }
  return model;
}

/** Black rock split by veins that still glow, brighter near the ground. */
function lavaRock(): VoxelModel {
  const model = new VoxelModel();
  const basalt: Ramp = ["#2f2a38", "#463e4c", "#6e6068"];
  boulder(model, [0, 1], [12, 11, 21], basalt, { seed: 65, sides: 7, slope: 0.45 });
  boulder(model, [-6, -7], [5.5, 5, 9], basalt, { seed: 19, sides: 5, slope: 0.45 });
  const random = randomOf(12);
  const seeds = Array.from(
    { length: 15 },
    (): Vector => [random() * 26 - 13, random() * 26 - 13, random() * 22],
  );
  model.paint((x, y, z) => {
    const ranked = seeds
      .map(([a, b, c]) => Math.hypot(x - a, y - b, z - c))
      .sort((one, two) => one - two);
    const gap = (ranked[1] ?? 0) - (ranked[0] ?? 0);
    const width = 1.5 - z * 0.035;
    return gap < width * 0.5
      ? "#ffd75e"
      : gap < width
        ? "#ff7a2f"
        : gap < width + 0.5
          ? "#a8303a"
          : null;
  });
  return model;
}

export type Sheet = Prop & Required<Pick<Prop, "place" | "ground">>;

/** What the places of the Adventure still lacked, the most fought in first. */
export const PLACES: readonly Sheet[] = [
  {
    id: "cloture",
    name: "Clôture",
    family: "Mobilier",
    place: "Routes, 900 combats, et les ranchs d'Alola",
    ground: "grass",
    note: "Deux poteaux et deux lisses qui vont jusqu'au bord de la case : les clôtures se raccordent.",
    footprint: [1, 1],
    height: 0.5,
    build: fence,
  },
  {
    id: "cloture-angle",
    name: "Angle de clôture",
    family: "Mobilier",
    place: "Routes, 900 combats, et les ranchs d'Alola",
    ground: "grass",
    note: "Pour fermer un enclos : il se raccorde à la clôture par deux côtés.",
    footprint: [1, 1],
    height: 0.5,
    build: fenceCorner,
  },
  {
    id: "muret",
    name: "Muret de pierres",
    family: "Rochers",
    place: "Routes, 900 combats, et abords des villages",
    ground: "grass",
    note: "Des pierres plates posées sans mortier. On voit par-dessus, on ne passe pas.",
    footprint: [1, 1],
    height: 0.5,
    build: dryWall,
  },
  {
    id: "foin",
    name: "Botte de foin",
    family: "Mobilier",
    place: "Routes et prés de Paldea, Galar et Alola",
    ground: "grass",
    note: "Roulée, tenue par deux ficelles, la spirale visible au bout.",
    footprint: [1, 1],
    height: 1,
    build: hayBale,
  },
  {
    id: "rambarde",
    name: "Rambarde d'Arène",
    family: "Mobilier",
    place: "Arènes et Ligues, 386 combats",
    ground: "paving",
    note: "Le bord du terrain officiel, un bourrelet rouge au-dessus. Sans type : le rouge prendra la couleur de l'Arène.",
    footprint: [1, 1],
    height: 0.5,
    redone: "Elle faisait vitrine de magasin : un muret plein, peint comme une Ball.",
    build: arenaBarrier,
  },
  {
    id: "projecteur",
    name: "Projecteur",
    family: "Mobilier",
    place: "Arènes, Ligues et stades de Galar",
    ground: "paving",
    note: "Un par coin de terrain, il éclaire les gradins et les entrées.",
    footprint: [1, 1],
    height: 1,
    redone:
      "Ses lampes viraient au gris à l'ombre : un gros projecteur posé au sol, tourné vers le haut.",
    build: floodlight,
  },
  {
    id: "wagonnet",
    name: "Wagonnet",
    family: "Mobilier",
    place: "Grottes et mines, 382 combats : Mine de Charbourg, Mine de Galar, Île de Fer",
    ground: "rock",
    note: "Plein de minerai, sur un bout de rail qui se raccorde au suivant.",
    footprint: [1, 1],
    height: 1,
    build: mineCart,
  },
  {
    id: "etai",
    name: "Étai de mine",
    family: "Mobilier",
    place: "Grottes, mines et Routes Victoire",
    ground: "rock",
    note: "Trois cases de large : un poteau dans chaque case du bord, celle du milieu est libre.",
    footprint: [3, 1],
    height: 2,
    stand: "under",
    build: pitProps,
  },
  {
    id: "caisses",
    name: "Caisses",
    family: "Mobilier",
    place: "Bâtiments et repaires, 339 combats, et les ports",
    ground: "wood",
    note: "Trois caisses et un sac : de quoi se cacher dans un entrepôt.",
    footprint: [1, 1],
    height: 1,
    build: crates,
  },
  {
    id: "ordinateur",
    name: "Ordinateur de labo",
    family: "Mobilier",
    place: "Repaires des Teams Rocket, Galaxie et Flare, labos",
    ground: "paving",
    note: "Une courbe défile à l'écran, les voyants clignotent.",
    footprint: [1, 1],
    height: 1.5,
    frames: SCREEN_FRAMES,
    build: computer,
  },
  {
    id: "cuve",
    name: "Cuve de labo",
    family: "Mobilier",
    place: "Repaires, Manoir Pokémon, Paradis Æther",
    ground: "paving",
    note: "Des bulles montent dans un liquide vert. Personne dedans, pour l'instant.",
    footprint: [1, 1],
    height: 2,
    frames: TANK_FRAMES,
    redone: "Un bac carré à vitres plates, aux bulles plus simples et plus nettes.",
    build: tank,
  },
  {
    id: "tombe",
    name: "Pierre tombale",
    family: "Mobilier",
    place: "Tour Pokémon, Mont Mémoria, Tour Perdue, Tour des Cieux",
    ground: "paving",
    note: "Une Ball gravée, un peu de mousse, des fleurs au pied.",
    footprint: [1, 1],
    height: 1,
    build: grave,
  },
  {
    id: "pierres-dressees",
    name: "Pierres dressées",
    family: "Rochers",
    place: "Ruines, prés et sommets, 99 combats dont 50 à Alola",
    ground: "grass",
    note: "Une grande et une petite, des cercles gravés. À poser en cercle.",
    footprint: [1, 1],
    height: 1.5,
    build: standingStones,
  },
  {
    id: "barque",
    name: "Barque",
    family: "Mobilier",
    place: "Mer, lacs et plages, 281 combats dont 106 à Hoenn",
    ground: "water",
    note: "Deux cases de long, deux bancs, les rames rangées dedans.",
    footprint: [2, 1],
    height: 0.5,
    build: rowingBoat,
  },
  {
    id: "ponton",
    name: "Ponton",
    family: "Mobilier",
    place: "Mer, lacs et plages, 281 combats dont 106 à Hoenn",
    ground: "water",
    note: "Des planches au ras de l'eau, une bitte d'amarrage de chaque côté. Il se prolonge case par case.",
    footprint: [1, 1],
    height: 0,
    stand: "on",
    build: pier,
  },
  {
    id: "bouee",
    name: "Bouée",
    family: "Mobilier",
    place: "Chenaux de Hoenn, Kanto et Sinnoh",
    ground: "water",
    note: "Rouge et blanche, une lampe au sommet : un obstacle qu'on repère de loin sur l'eau.",
    footprint: [1, 1],
    height: 1,
    build: buoy,
  },
  {
    id: "nenuphars",
    name: "Nénuphars",
    family: "Plantes",
    place: "Lacs, étangs et marais",
    ground: "water",
    note: "Quatre feuilles à plat sur l'eau et une fleur ouverte.",
    footprint: [1, 1],
    height: 0,
    stand: "on",
    build: waterLilies,
  },
  {
    id: "souche",
    name: "Souche",
    family: "Arbres",
    place: "Forêts, 191 combats, et bords de route",
    ground: "grass",
    note: "Les cernes du bois, deux champignons et une pousse têtue.",
    footprint: [1, 1],
    height: 0.5,
    build: stump,
  },
  {
    id: "tronc",
    name: "Tronc couché",
    family: "Arbres",
    place: "Forêts de Hoenn, Unys et Alola",
    ground: "grass",
    note: "Deux cases de long, creux aux deux bouts, moussu dessus : un mur bas naturel.",
    footprint: [2, 1],
    height: 0.5,
    build: fallenLog,
  },
  {
    id: "etal",
    name: "Étal de marché",
    family: "Mobilier",
    place: "Villes, 128 combats, surtout Paldea, Galar, Sinnoh et Unys",
    ground: "paving",
    note: "Deux cases, quatre cageots de Baies sous une toile rayée.",
    footprint: [2, 1],
    height: 1.5,
    build: marketStall,
  },
  {
    id: "rocher-neige",
    name: "Rocher enneigé",
    family: "Rochers",
    place: "Neige, 79 combats : Sinnoh, Kalos, Galar et Paldea",
    ground: "snow",
    note: "Une ardoise sombre, la neige posée sur ses replats.",
    footprint: [1, 1],
    height: 1,
    redone:
      "Il ressemblait à un champignon : large au pied, la neige seulement sur ce qui est plat.",
    build: snowyRock,
  },
  {
    id: "cactus",
    name: "Cactus",
    family: "Plantes",
    place: "Déserts, 73 combats dont 36 à Unys",
    ground: "sand",
    note: "Deux bras, des côtes bien marquées, deux fleurs. Un petit pousse au pied.",
    footprint: [1, 1],
    height: 1.5,
    build: cactus,
  },
  {
    id: "rocher-lave",
    name: "Roche de lave",
    family: "Rochers",
    place: "Volcans, 58 combats : Hoenn, Sinnoh et Alola",
    ground: "magma",
    note: "Du basalte noir, fendu de veines encore rouges.",
    footprint: [1, 1],
    height: 1,
    build: lavaRock,
  },
];
