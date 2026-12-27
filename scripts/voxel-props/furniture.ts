import { type VoxelColor, VoxelModel } from "../voxel-model.js";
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

/** The red gate of a shrine: two leaning posts, two beams, the upper one curved. */
function torii(): VoxelModel {
  const model = new VoxelModel();
  for (const side of [-1, 1]) {
    limb(model, [side * 18, 0, 0], [side * 16, 0, 48], 3, 2.6, "#d9452f");
    limb(model, [side * 18, 0, 0], [side * 17.8, 0, 6], 3.8, 3.6, "#3b4252");
  }
  model.box([-21, -2, 36], [20, 1, 39], "#d9452f");
  model.box([-2, -2, 40], [1, 1, 47], "#ffd75e");
  for (let x = -27; x < 27; x++) {
    const curl = Math.round(4 * (Math.abs(x + 0.5) / 27) ** 3);
    model.box([x, -3, 48 + curl], [x, 2, 51 + curl], "#d9452f");
    model.box([x, -4, 52 + curl], [x, 3, 54 + curl], "#3b4252");
    model.box([x, -4, 54 + curl], [x, 3, 54 + curl], "#566b86");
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

function signpost(): VoxelModel {
  const model = new VoxelModel();
  model.box([-8, -1, 0], [-6, 0, 20], WOOD[0]);
  model.box([5, -1, 0], [7, 0, 20], WOOD[0]);
  model.box([-11, -2, 8], [10, 0, 22], WOOD[1]);
  model.box([-10, -3, 9], [9, -2, 21], "#e6c896");
  for (const [z, length] of [
    [18, 14],
    [15, 16],
    [12, 9],
  ] as const) {
    model.box([-8, -4, z], [-8 + length, -4, z], WOOD[1]);
  }
  model.box([-12, -3, 23], [11, 1, 24], WOOD[2]);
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

/** Two basins and falling water. */
function fountain(): VoxelModel {
  const model = new VoxelModel();
  ring(model, [0, 9], [19, 23]);
  disc(model, 19, 6, "#4a9ad8", "#a8def5");
  limb(model, [0, 0, 0], [0, 0, 24], 4, 3, STONE[1]);
  for (let z = 20; z < 27; z++) {
    const radius = 4 + (z - 20) * 1.1;
    blob(model, [0, 0, z + 0.5], [radius, radius, 0.6], z === 26 ? STONE[2] : STONE[1]);
  }
  disc(model, 9, 26, "#4a9ad8", "#a8def5");
  limb(model, [0, 0, 26], [0, 0, 36], 1.4, 1, "#a8def5");
  blob(model, [0, 0, 36], [2.6, 2.6, 2], "#e6faff");
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    for (let step = 0; step <= 24; step++) {
      const far = 10 + step * 0.22;
      const z = 27 - 20 * (step / 24) ** 1.6;
      const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far];
      blob(model, [x, y, z], [1, 1, 1], step % 5 < 2 ? "#e6faff" : "#8fd0f0");
    }
  }
  return model;
}

/** A stone Diglett on a plinth. */
function statue(): VoxelModel {
  const model = new VoxelModel();
  model.box([-11, -11, 0], [10, 10, 3], STONE[0]);
  model.box([-10, -10, 4], [9, 9, 9], STONE[1]);
  model.box([-11, -11, 10], [10, 10, 11], STONE[2]);
  model.box([-6, -11, 5], [5, -11, 8], "#e8b54a");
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
  shade(model, SKIN, STONE, { light: 0.5, shade: -0.1, rough: 0.15 });
  for (const x of [-4, 2]) {
    model.box([x, -8, 24], [x + 1, -5, 27], "#4a5160");
  }
  return model;
}

/** The ball left on the ground, one never walks past. */
function lostBall(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -6; x < 6; x++) {
    for (let y = -6; y < 6; y++) {
      for (let z = 0; z < 12; z++) {
        const [u, v, w] = [x + 0.5, y + 0.5, z - 5.5];
        if (Math.hypot(u, v, w) > 6) {
          continue;
        }
        const belt = Math.abs(w) < 1;
        const front = Math.hypot(u, w);
        const button = v < 0 && front < 2.6 ? (front < 1.5 ? "#ffffff" : "#3b4252") : null;
        const half =
          w > 0 ? (w > 3.5 && u < 1 ? "#ff8a6b" : "#e2403a") : w < -4 ? "#c7ccd0" : "#f7f3ea";
        model.set(x, y, z, button ?? (belt ? "#3b4252" : half));
      }
    }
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
    note: "Deux vasques pour une grande place. L'eau est figée pour l'instant.",
    footprint: [2, 2],
    height: 1.5,
    build: fountain,
  }),
  furniture({
    id: "portique",
    name: "Portique de sanctuaire",
    note: "Johto et Sinnoh. Large de deux cases, on passe dessous.",
    footprint: [2, 1],
    height: 2.5,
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
    height: 1,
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
    build: statue,
  }),
  furniture({
    id: "ball",
    name: "Ball oubliée",
    note: "Posée au sol, à l'échelle d'un objet qu'on ramasse.",
    footprint: [1, 1],
    height: 0.5,
    build: lostBall,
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
