#!/usr/bin/env tsx
/**
 * build-voxel-props : dessine par le code quatre obstacles en voxel, et écrit pour chacun le `.glb`
 * du jeu et le `.gox` à retoucher dans Goxel. Dessins originaux.
 *
 *   ./node_modules/.bin/tsx scripts/build-voxel-props.ts
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { type VoxelColor, VoxelModel } from "./voxel-model.js";

const ROOT = resolve(import.meta.dirname, "..");

/** Colours of the game's textures and of its tree and rock, so that the props sit with them. */
const BARK: VoxelColor = "#553216";
const BARK_LIGHT: VoxelColor = "#6e4522";
const BARK_DARK: VoxelColor = "#43270f";
const CUT_WOOD: VoxelColor = "#c6a26b";
const CUT_WOOD_RING: VoxelColor = "#a57b45";
const PLANK: VoxelColor = "#b57329";
const PLANK_LIGHT: VoxelColor = "#c98a35";
const FRAME: VoxelColor = "#945229";
const FRAME_DARK: VoxelColor = "#7b4221";
/** Weathered wood, duller than the crate: a fence stands outside. */
const POST: VoxelColor = "#7a5230";
const POST_LIGHT: VoxelColor = "#a87b4c";
const RAIL: VoxelColor = "#93683e";
const STONE: VoxelColor = "#546b79";
const MOSS: VoxelColor = "#2f7a1c";
const MOSS_LIGHT: VoxelColor = "#42944a";

/** A steady pseudo-random number in [0, 1) for a cell of the drawing. */
function grain(a: number, b: number, seed: number): number {
  const mixed = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453;
  return mixed - Math.floor(mixed);
}

function stump(): VoxelModel {
  const model = new VoxelModel();
  const roots = [0.4, 1.7, 2.9, 4.1, 5.3];
  for (let x = -12; x < 12; x++) {
    for (let y = -12; y < 12; y++) {
      const [px, py] = [x + 0.5, y + 0.5];
      const radius = Math.hypot(px, py);
      const angle = (Math.atan2(py, px) + 2 * Math.PI) % (2 * Math.PI);
      const root = Math.max(
        ...roots.map((at) => Math.cos(angle - at) ** 24 * Number(Math.cos(angle - at) > 0)),
      );
      // The saw left a taller lip on one side.
      const top = px + py > 8.6 && radius > 5.4 ? 12 : 10;
      for (let z = 0; z < top; z++) {
        const spread = z < 5 ? ((5 - z) ** 2 / 25) * (1.2 + 4.2 * root) : 0;
        if (radius <= 7.2 + spread) {
          model.set(x, y, z, BARK);
        }
      }
    }
  }
  model.paint((x, y, z) => {
    const radius = Math.hypot(x + 0.5, y + 0.5);
    if (!model.has(x, y, z + 1) && z >= 9) {
      if (radius > 6.2 || z > 9) {
        return z > 9 ? BARK : BARK_LIGHT;
      }
      return Math.floor(radius) % 2 === 1 ? CUT_WOOD_RING : CUT_WOOD;
    }
    const groove = Math.round(((Math.atan2(y + 0.5, x + 0.5) + Math.PI) * 18) / Math.PI);
    const tone = grain(groove, Math.floor(z / 5), 3);
    if (z > 9) {
      return null;
    }
    return tone < 0.28 ? BARK_DARK : tone > 0.78 ? BARK_LIGHT : null;
  });
  return model;
}

/** Runs along `y`, edge to edge, so that a row of them reads as one fence. */
function fence(): VoxelModel {
  const model = new VoxelModel();
  for (const bottom of [5, 12]) {
    model.box([-1, -12, bottom], [0, 11, bottom + 3], RAIL);
    model.paint((_x, y, z) => (z === bottom + 1 && grain(y >> 2, z, 9) < 0.5 ? POST_LIGHT : null));
  }
  for (const start of [-8, 4]) {
    model.box([-2, start, 0], [1, start + 3, 17], POST);
    model.box([-1, start + 1, 18], [0, start + 2, 18], POST_LIGHT);
    model.paint((x, y, z) =>
      y >= start && y <= start + 3 && z < 17 && grain(x * 5 + y, z >> 2, 4) < 0.22 ? BARK : null,
    );
  }
  return model;
}

function mossyRock(): VoxelModel {
  const model = new VoxelModel();
  // Squarish lumps, like the game's rocks: [centre, half-sizes].
  const lumps = [
    [
      [0, 0, 5],
      [11.4, 10.6, 9],
    ],
    [
      [-1.5, 1, 13],
      [8, 7.6, 8.4],
    ],
    [
      [6, -5, 4],
      [5.8, 5.8, 8],
    ],
    [
      [-6, -6, 2],
      [5.6, 5.4, 6],
    ],
  ] as const;
  for (let x = -12; x < 12; x++) {
    for (let y = -12; y < 12; y++) {
      for (let z = 0; z < 22; z++) {
        const inside = lumps.some(([centre, half]) => {
          const distance = [x + 0.5, y + 0.5, z + 0.5].reduce(
            (sum, value, i) => sum + Math.abs((value - (centre[i] ?? 0)) / (half[i] ?? 1)) ** 2.7,
            0,
          );
          return distance <= 1;
        });
        if (inside) {
          model.set(x, y, z, STONE);
        }
      }
    }
  }
  const topAt = (x: number, y: number): number => {
    let top = 21;
    while (top >= 0 && !model.has(x, y, top)) {
      top--;
    }
    return top;
  };
  /** Moss settles where the stone is nearly flat, and leaves a few bare spots. */
  const isMossy = (x: number, y: number): boolean => {
    const top = topAt(x, y);
    const steepest = Math.min(topAt(x + 1, y), topAt(x - 1, y), topAt(x, y + 1), topAt(x, y - 1));
    return top >= 9 && top - steepest <= 1 && Math.sin(x * 0.45 + 1) + Math.cos(y * 0.5) > -0.35;
  };
  model.paint((x, y, z) => {
    const depth = topAt(x, y) - z;
    if (isMossy(x, y)) {
      return depth <= 1 ? (grain(x >> 1, y >> 1, 2) > 0.72 ? MOSS_LIGHT : MOSS) : null;
    }
    // A short fringe hangs over the edge of each patch.
    const hangs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx = 0, dy = 0]) => isMossy(x + dx, y + dy));
    return hangs && depth < 1 + grain(x, y, 5) * 3 ? MOSS : null;
  });
  return model;
}

function crate(): VoxelModel {
  const model = new VoxelModel();
  const [low, high, top] = [-10, 9, 19];
  model.box([low, low, 0], [high, high, top], PLANK);
  model.paint((x, y, z) => {
    const edges =
      Number(x < low + 3 || x > high - 3) +
      Number(y < low + 3 || y > high - 3) +
      Number(z < 3 || z > top - 3);
    if (edges >= 2) {
      return FRAME;
    }
    const isLid = z > top - 3;
    // The planks: upright on the sides, along `x` on the lid.
    const across = isLid ? y - low : x < low + 1 || x > high - 1 ? y - low : x - low;
    return across % 5 === 2 ? FRAME_DARK : null;
  });
  // The frame stands one voxel out of the planks.
  for (let a = low + 3; a <= high - 3; a++) {
    for (let b = 3; b <= top - 3; b++) {
      for (const [x, y] of [
        [a, low],
        [a, high],
        [low, a],
        [high, a],
      ] as const) {
        model.remove(x, y, b);
      }
    }
    for (let b = low + 3; b <= high - 3; b++) {
      model.remove(a, b, top);
    }
  }
  model.paint((x, y, z) => {
    const isOnFrame = x === low || x === high || y === low || y === high || z === top || z === 0;
    if (isOnFrame) {
      return null;
    }
    const onSide = x === low + 1 || x === high - 1;
    const across = z === top - 1 || onSide ? y - low : x - low;
    if (across % 5 === 2) {
      return FRAME_DARK;
    }
    return grain(Math.floor((across + 2) / 5), z === top - 1 ? 1 : 0, 6) > 0.5
      ? PLANK_LIGHT
      : PLANK;
  });
  return model;
}

const PROPS = {
  stump: stump(),
  fence: fence(),
  "mossy-rock": mossyRock(),
  crate: crate(),
};

for (const [name, model] of Object.entries(PROPS)) {
  writeFileSync(resolve(ROOT, `packages/app/public/assets/decorations/${name}.glb`), model.toGlb());
  writeFileSync(resolve(ROOT, `assets-src/voxel/goxel/${name}.gox`), await model.toGox(name));
}
