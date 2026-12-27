import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import {
  blob,
  foliage,
  grain,
  type Prop,
  paintBark,
  type Ramp,
  shade,
  trunk,
  upwardness,
} from "./kit.js";

const LEAF: VoxelColor = "#ff00ff";
const WOOD: VoxelColor = "#ff00fe";

const GREEN: Ramp = ["#1f6b3a", "#38963c", "#74c24a"];
const DEEP_GREEN: Ramp = ["#1b5747", "#2b7d50", "#58a85a"];
const PINK: Ramp = ["#c9649c", "#f09abf", "#ffd0dc"];
const BARK: Ramp = ["#5a3a2a", "#7d5236", "#a06f45"];
const PALE_BARK: Ramp = ["#6d4a45", "#8f6453", "#b58868"];

function finish(model: VoxelModel, leaves: Ramp, bark: Ramp, seed: number): VoxelModel {
  shade(model, LEAF, leaves, { seed });
  paintBark(model, WOOD, bark, seed);
  return model;
}

/** Three cushions, the tree every route is lined with. */
function roundTree(leaves: Ramp, seed: number, size: number): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 20 * size, 4.2 * size, WOOD, { seed });
  foliage(model, [0, 0, 30 * size], [17 * size, 17 * size, 12 * size], LEAF, {
    seed,
    tufts: 18,
    tuft: 6.5 * size,
  });
  foliage(model, [0, 0, 43 * size], [13 * size, 13 * size, 11 * size], LEAF, {
    seed: seed + 1,
    tufts: 14,
    tuft: 6 * size,
  });
  return finish(model, leaves, BARK, seed);
}

/** Skirts of needles one above the other, each with a ragged hem. */
function fir(leaves: Ramp, seed: number, tiers: number, width: number, snow = false): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 14, 3.6, WOOD, { seed, roots: 5 });
  const step = 11;
  for (let tier = 0; tier < tiers; tier++) {
    const bottom = 9 + tier * step;
    const reach = width * (1 - (tier / tiers) * 0.72);
    const height = step + 6;
    for (let x = -24; x < 24; x++) {
      for (let y = -24; y < 24; y++) {
        const radius = Math.hypot(x + 0.5, y + 0.5);
        const angle = Math.atan2(y + 0.5, x + 0.5);
        const lobe = 0.5 + 0.5 * Math.cos(angle * 7 + tier * 1.9 + seed);
        const hem = bottom + (1 - lobe) * 3.5;
        for (let z = Math.floor(hem); z < bottom + height; z++) {
          const along = (z - bottom) / height;
          if (radius <= (reach + lobe * 1.6) * (1 - along) ** 0.85) {
            model.set(x, y, z, LEAF);
          }
        }
      }
    }
  }
  blob(model, [0, 0, 9 + tiers * step + 5], [1.6, 1.6, 4], LEAF);
  if (snow) {
    const white: VoxelColor = "#ff00fd";
    const heavy = model.positions().filter(([x, y, z]) => {
      const up = model.colorAt(x, y, z) === LEAF ? upwardness(model, x, y, z) : null;
      // Lies on the outer half of each skirt, and slides off its hem here and there.
      return up !== null && up > 0.12 + grain(x >> 2, y >> 2, seed) * 0.3;
    });
    for (const [x, y, z] of heavy) {
      model.set(x, y, z, white);
      model.set(x, y, z + 1, white);
    }
    shade(model, white, ["#9fbfe0", "#dcecf8", "#ffffff"], { seed, light: 0.35 });
  }
  shade(model, LEAF, leaves, { seed, light: 0.5, shade: -0.2 });
  paintBark(model, WOOD, BARK, seed);
  return model;
}

/** A leaning trunk under one wide cloud of petals, some of them fallen. */
function blossomTree(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 25, 3.4, WOOD, { seed: 4, roots: 4, lean: [2, 1] });
  foliage(model, [-6, 3, 34], [14, 13, 9], LEAF, { seed: 5, tufts: 13, tuft: 6 });
  foliage(model, [8, -4, 37], [13, 14, 9], LEAF, { seed: 6, tufts: 13, tuft: 6 });
  foliage(model, [1, 1, 45], [12, 12, 8], LEAF, { seed: 7, tufts: 11, tuft: 5.5 });
  finish(model, PINK, PALE_BARK, 5);
  return model;
}

export const TREES: readonly Prop[] = [
  {
    id: "arbre-rond",
    name: "Arbre rond",
    family: "Arbres",
    note: "L'arbre des routes de Kanto. Le remplaçant le plus direct du tien.",
    footprint: [1, 1],
    height: 3,
    wind: 0.035,
    build: () => roundTree(GREEN, 1, 1),
  },
  {
    id: "sapin",
    name: "Sapin",
    family: "Arbres",
    note: "Pour Sinnoh et les montagnes.",
    footprint: [1, 1],
    height: 3,
    wind: 0.03,
    build: () => fir(DEEP_GREEN, 2, 4, 15),
  },
  {
    id: "sapin-neige",
    name: "Sapin enneigé",
    family: "Arbres",
    note: "Le même bois, plus trapu, chargé de neige.",
    footprint: [1, 1],
    height: 2.5,
    wind: 0.02,
    build: () => fir(DEEP_GREEN, 3, 3, 16, true),
  },
  {
    id: "arbre-fleurs",
    name: "Arbre en fleurs",
    family: "Arbres",
    note: "Un nuage de pétales pour les villes de Johto et de Sinnoh.",
    footprint: [1, 1],
    height: 3,
    wind: 0.04,
    build: blossomTree,
  },
];
