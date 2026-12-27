import { type Vector, type VoxelColor, VoxelModel } from "../voxel-model.js";
import {
  blob,
  foliage,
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

const LEAF: VoxelColor = "#ff00ff";
const WOOD: VoxelColor = "#ff00fe";

const GREEN: Ramp = ["#1f6b3a", "#38963c", "#74c24a"];
const DEEP_GREEN: Ramp = ["#1b5747", "#2b7d50", "#58a85a"];
const PINK: Ramp = ["#c9649c", "#f09abf", "#ffd0dc"];
const OLIVE: Ramp = ["#3d6b2c", "#5f9438", "#9cc24c"];
const AUTUMN: Ramp = ["#b8432f", "#e2762f", "#ffb648"];
const WILLOW: Ramp = ["#3f7a45", "#69a84b", "#a9d063"];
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

/** Flat clouds of leaves on open branches, wider than tall: the lone tree on a hill. */
function wideTree(leaves: Ramp, seed: number): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 20, 4.4, WOOD, { seed, roots: 5 });
  const clouds: readonly (readonly [Vector, Vector])[] = [
    [
      [-10, 5, 32],
      [12, 11, 7],
    ],
    [
      [10, 7, 36],
      [12, 11, 7],
    ],
    [
      [3, -9, 33],
      [13, 11, 7],
    ],
    [
      [0, 1, 43],
      [13, 13, 7],
    ],
  ];
  for (const [i, [centre, half]] of clouds.entries()) {
    limb(model, [0, 0, 16], centre, 3, 1.6, WOOD);
    foliage(model, centre, half, LEAF, { seed: seed + i, tufts: 12, tuft: 5 });
  }
  return finish(model, leaves, BARK, seed);
}

/** A tall flame of leaves on a bare trunk, and what already fell around it. */
function maple(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 24, 3.4, WOOD, { seed: 12, roots: 4 });
  for (const [side, lift] of [
    [-1, 27],
    [1, 30],
  ] as const) {
    limb(model, [0, 0, 15], [side * 8, side * 3, lift], 2, 1.4, WOOD);
  }
  for (const [i, [height, wide, tall]] of (
    [
      [29, 14, 8],
      [40, 16, 10],
      [52, 12, 9],
      [62, 7, 8],
    ] as const
  ).entries()) {
    foliage(model, [i % 2, -(i % 2), height], [wide, wide, tall], LEAF, {
      seed: 12 + i,
      tufts: 15,
      tuft: wide * 0.36,
    });
  }
  finish(model, AUTUMN, BARK, 12);
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.39996;
    const away = 5 + ((i * 5) % 7);
    const [x, y] = [Math.round(Math.cos(angle) * away), Math.round(Math.sin(angle) * away)];
    model.box([x, y, 0], [x + 1, y + (i % 2), 0], AUTUMN[(i % 3) as 0 | 1 | 2]);
  }
  return model;
}

/** A bent trunk ringed like a rope, and a star of hanging leaves. */
function palm(): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(9);
  const at = (along: number): Vector => [-7 + 9 * along ** 2, 2 - 3 * along, along * 45];
  for (let i = 0; i < 22; i++) {
    const wide = i % 2 === 0 ? 3.3 : 2.6;
    limb(
      model,
      at(i / 22),
      at((i + 1) / 22),
      wide - i * 0.04,
      wide - i * 0.04,
      i % 2 === 0 ? "#b88a55" : "#94683f",
    );
  }
  const top = at(1);
  for (let leaf = 0; leaf < 9; leaf++) {
    const angle = (leaf * 2 * Math.PI) / 9 + random() * 0.25;
    const reach = 18 + random() * 3;
    const rise = leaf % 2 === 0 ? 8 : 4;
    for (let step = 0; step <= 40; step++) {
      const along = step / 40;
      const far = along * reach;
      const z = top[2] + rise * Math.sin(along * 2.2) - 17 * along ** 2.4;
      const width = 3.6 * Math.sin(Math.PI * Math.min(1, along * 0.85 + 0.12));
      for (let side = -width; side <= width; side += 0.5) {
        const [x, y] = [
          top[0] + Math.cos(angle) * far - Math.sin(angle) * side,
          top[1] + Math.sin(angle) * far + Math.cos(angle) * side,
        ];
        const tone =
          Math.abs(side) < 0.6 ? "#a6d857" : (step >> 2) % 2 === 0 ? "#4fae4a" : "#2f8a48";
        model.set(Math.round(x), Math.round(y), Math.round(z - Math.abs(side) * 0.7), tone);
        model.set(
          Math.round(x),
          Math.round(y),
          Math.round(z - Math.abs(side) * 0.7) - 1,
          "#22704a",
        );
      }
    }
  }
  for (const [x, y] of [
    [3, 1],
    [-3, 2],
    [1, -4],
  ] as const) {
    blob(model, [top[0] + x, top[1] + y, top[2] - 3], [3, 3, 3], "#8a5636");
    model.set(Math.round(top[0] + x - 1), Math.round(top[1] + y - 1), top[2] - 1, "#c08a58");
  }
  return model;
}

/** The small tree one stops at: a ball of leaves and big fruit all around. */
function berryTree(fruit: readonly [VoxelColor, VoxelColor]): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 12, 2.8, WOOD, { seed: 13 });
  foliage(model, [0, 0, 20], [12, 12, 10], LEAF, { seed: 14, tufts: 15, tuft: 5 });
  finish(model, OLIVE, BARK, 14);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const height = 15 + ((i * 5) % 12);
    const reach = 11.5 * Math.sqrt(Math.max(0.2, 1 - ((height - 20) / 11) ** 2));
    const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    blob(model, [x, y, height], [2.3, 2.3, 2.5], fruit[0]);
    blob(model, [x, y, height + 1.6], [1.4, 1.4, 1], fruit[1]);
  }
  return model;
}

/** Five canes of different heights, their joints marked, thin leaves near the top. */
function bamboo(): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(17);
  for (const [i, [x, y]] of (
    [
      [-6, -4],
      [4, -7],
      [7, 3],
      [-2, 6],
      [-8, 5],
    ] as const
  ).entries()) {
    const height = 40 + ((i * 7) % 17);
    const [bendX, bendY] = [x * 0.35, y * 0.35];
    for (let z = 0; z < height; z++) {
      const along = z / height;
      const color = z % 9 === 0 ? "#d6e58a" : z % 9 === 1 ? "#4c8a3a" : "#7fb84e";
      blob(
        model,
        [x + bendX * along ** 2, y + bendY * along ** 2, z + 0.5],
        [1.7, 1.7, 0.6],
        color,
      );
    }
    for (let z = 18 + i; z < height; z += 2) {
      const angle = random() * 7;
      for (let step = 1; step < 9; step++) {
        const flat = 1.2 + step;
        const [u, v] = [
          x + bendX * (z / height) ** 2 + Math.cos(angle) * flat,
          y + bendY * (z / height) ** 2 + Math.sin(angle) * flat,
        ];
        const drop = Math.round(z + 2 - (step - 2) ** 2 * 0.12);
        const color = step < 4 ? "#3f9a45" : "#79c14d";
        model.set(Math.round(u), Math.round(v), drop, color);
        if (step > 1 && step < 6) {
          model.set(Math.round(u - Math.sin(angle)), Math.round(v + Math.cos(angle)), drop, color);
        }
      }
    }
  }
  return model;
}

/** Bare forks and a hollow: Lavanville, or a battlefield that burnt. */
function deadTree(): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(23);
  trunk(model, 22, 4.4, WOOD, { seed: 21, roots: 5, lean: [-2, 1] });
  const grow = (
    from: Vector,
    angle: number,
    rise: number,
    length: number,
    radius: number,
  ): void => {
    const end: Vector = [
      from[0] + Math.cos(angle) * length,
      from[1] + Math.sin(angle) * length,
      from[2] + rise * length,
    ];
    limb(model, from, end, radius, radius * 0.6, WOOD);
    if (radius > 1.1) {
      grow(end, angle + 0.7 + random() * 0.3, rise + 0.3, length * 0.7, radius * 0.62);
      grow(end, angle - 0.8 - random() * 0.3, rise * 0.7, length * 0.66, radius * 0.6);
    }
  };
  for (const angle of [0.3, 2.5, 4.4]) {
    grow([-2, 1, 20], angle, 1.1, 11, 2.7);
  }
  paintBark(model, WOOD, ["#5b5361", "#7f7480", "#aba0a3"], 21);
  blob(model, [-0.5, -4.6, 15], [2, 2, 3.2], "#2f2838");
  return model;
}

/** Curtains falling from a round head almost to the ground. */
function willow(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 26, 3.8, WOOD, { seed: 31, lean: [1, 0] });
  foliage(model, [0, 0, 37], [14, 14, 9], LEAF, { seed: 32, tufts: 15, tuft: 5.5 });
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.39996;
    const reach = 9 + ((i * 7) % 9);
    const [x, y] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
    const bottom = 8 + ((i * 5) % 13) + (17 - reach);
    limb(model, [x * 0.9, y * 0.9, 38], [x, y, bottom], 1.9, 1.1, LEAF);
  }
  shade(model, LEAF, WILLOW, { seed: 32, light: 0.35, shade: -0.02, rough: 0.7 });
  paintBark(model, WOOD, BARK, 31);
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
    id: "arbre-large",
    name: "Grand chêne",
    family: "Arbres",
    note: "Des nuages de feuilles à étages, plus large que haut.",
    footprint: [1, 1],
    height: 2.5,
    wind: 0.03,
    build: () => wideTree(OLIVE, 6),
  },
  {
    id: "arbre-petit",
    name: "Petit arbre",
    family: "Arbres",
    note: "Un jeune arbre, à la taille d'un Pokémon : pour casser les alignements.",
    footprint: [1, 1],
    height: 2,
    wind: 0.03,
    build: () => roundTree(GREEN, 9, 0.66),
  },
  {
    id: "erable",
    name: "Érable d'automne",
    family: "Arbres",
    note: "Les bois roux de Johto et de Kalos, ses feuilles tombées au pied.",
    footprint: [1, 1],
    height: 3,
    redone: "Haut et pointu comme une flamme, là où le chêne est large et plat.",
    wind: 0.035,
    build: maple,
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
  {
    id: "palmier",
    name: "Palmier",
    family: "Arbres",
    note: "Les plages d'Alola, tronc penché et noix de coco.",
    footprint: [1, 1],
    height: 2.5,
    wind: 0.06,
    build: palm,
  },
  {
    id: "arbre-baies",
    name: "Arbre à Baies",
    family: "Arbres",
    note: "Bas, rond, chargé de Baies Oran.",
    footprint: [1, 1],
    height: 1.5,
    wind: 0.025,
    build: () => berryTree(["#3f7fd6", "#8fc4f7"]),
  },
  {
    id: "bambou",
    name: "Bambous",
    family: "Arbres",
    note: "Cinq tiges qui plient ensemble : le plus vivant au vent.",
    footprint: [1, 1],
    height: 2.5,
    wind: 0.09,
    build: bamboo,
  },
  {
    id: "saule",
    name: "Saule",
    family: "Arbres",
    note: "Ses rideaux tombent presque au sol, au bord de l'eau.",
    footprint: [1, 1],
    height: 2.5,
    wind: 0.06,
    build: willow,
  },
  {
    id: "arbre-mort",
    name: "Arbre mort",
    family: "Arbres",
    note: "Lavanville, une tourbière ou un ancien incendie.",
    footprint: [1, 1],
    height: 2.5,
    wind: 0.012,
    build: deadTree,
  },
];
