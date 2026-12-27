import { type Vector, type VoxelColor, VoxelModel } from "../voxel-model.js";
import { blob, foliage, grain, limb, type Prop, type Ramp, randomOf, shade } from "./kit.js";

const LEAF: VoxelColor = "#ff00ff";
const GREEN: Ramp = ["#1f6b3a", "#38963c", "#74c24a"];
const FRESH: Ramp = ["#2f8a48", "#58b04a", "#a6d857"];

/** One blade from the ground: broad at the foot, a point at the tip, folded along its length. */
function blade(
  model: VoxelModel,
  foot: readonly [number, number],
  angle: number,
  reach: number,
  height: number,
  width: number,
  ramp: Ramp,
): void {
  const steps = Math.ceil(height * 1.6);
  for (let step = 0; step <= steps; step++) {
    const along = step / steps;
    const far = reach * along ** 1.8;
    const half = width * Math.min(1, 1.5 * (1 - along)) * 0.75;
    const tone = along > 0.7 ? ramp[2] : along > 0.3 ? ramp[1] : ramp[0];
    for (let side = -half; side <= half; side += 0.5) {
      model.set(
        Math.round(foot[0] + Math.cos(angle) * far - Math.sin(angle) * side),
        Math.round(foot[1] + Math.sin(angle) * far + Math.cos(angle) * side),
        Math.round(height * along),
        tone,
      );
    }
  }
}

function tuft(
  ramp: Ramp,
  blades: number,
  height: number,
  spread: number,
  seed: number,
): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(seed);
  for (let i = 0; i < blades; i++) {
    const angle = i * 2.39996;
    const away = spread * Math.sqrt((i + 0.5) / blades);
    blade(
      model,
      [Math.cos(angle) * away, Math.sin(angle) * away],
      angle + (random() - 0.5),
      height * (0.18 + random() * 0.22),
      height * (0.65 + random() * 0.35),
      1.6,
      ramp,
    );
  }
  return model;
}

function bush(seed: number, berries: VoxelColor | null): VoxelModel {
  const model = new VoxelModel();
  foliage(model, [-3, 1, 8], [9, 9, 9], LEAF, { seed, tufts: 12, tuft: 4.5 });
  foliage(model, [5, -2, 6], [7, 8, 7], LEAF, { seed: seed + 1, tufts: 10, tuft: 4 });
  shade(model, LEAF, GREEN, { seed });
  if (berries !== null) {
    for (const [x, y, z] of model.positions()) {
      const isPlace = x % 5 === 0 && y % 4 === 0 && z % 4 === 1;
      if (isPlace && !model.has(x, y - 1, z) && grain(x, y, z) > 0.25) {
        blob(model, [x, y - 0.5, z], [1.6, 1.6, 1.6], berries);
      }
    }
  }
  return model;
}

/** Five-petal heads turned to the sky, low enough to be walked on. */
function flowers(petals: readonly VoxelColor[], seed: number): VoxelModel {
  const model = tuft(FRESH, 11, 4, 10, seed);
  const random = randomOf(seed + 5);
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.39996 + 0.4;
    const away = 2 + i * 1.35;
    const [x, y] = [Math.round(Math.cos(angle) * away), Math.round(Math.sin(angle) * away)];
    const height = 2 + Math.round(random() * 2);
    limb(model, [x + 0.5, y + 0.5, 0], [x + 0.5, y + 0.5, height], 0.6, 0.6, "#3f9a45");
    const color = petals[i % petals.length] ?? "#ffffff";
    for (let u = -2; u <= 2; u++) {
      for (let v = -2; v <= 2; v++) {
        if (Math.abs(u) + Math.abs(v) <= 3 && Math.abs(u) !== Math.abs(v)) {
          model.set(x + u, y + v, height + (Math.abs(u) + Math.abs(v) > 1 ? 1 : 0), color);
        }
      }
    }
    model.set(x, y, height + 1, "#ffd75e");
  }
  return model;
}

/** Four tall suns around the cell, faces to the front. */
function sunflowers(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, height] of [
    [-8, -2, 28],
    [6, 9, 36],
    [9, -7, 24],
    [-6, 10, 32],
  ] as const) {
    limb(model, [x, y, 0], [x, y, height], 1, 1, "#4c9a40");
    for (const side of [-1, 1]) {
      blob(model, [x + side * 3.5, y, height * 0.45 + side * 2], [3.4, 2, 1.1], "#5fb24a");
    }
    for (let u = -6; u <= 6; u++) {
      for (let w = -6; w <= 6; w++) {
        const far = Math.hypot(u, w);
        const ray = 5.2 + Math.cos(Math.atan2(w, u) * 10) * 0.9;
        if (far <= ray) {
          const isHeart = far < 2.8;
          const color = isHeart
            ? (u + w) % 2 === 0
              ? "#6b4029"
              : "#8a5636"
            : far > 4.4
              ? "#ffd23f"
              : "#f7a928";
          model.set(
            x + u,
            Math.round(y - 2 - (isHeart ? 1 : 0) + w * 0.8),
            height + Math.round(w * 0.75) + 1,
            color,
          );
          model.set(x + u, Math.round(y - 1 + w * 0.8), height + Math.round(w * 0.75), "#5fb24a");
        }
      }
    }
  }
  return model;
}

/** Brown velvet heads around low blades: the edge of a pond. */
function reeds(): VoxelModel {
  const model = tuft(["#3f7a45", "#6aa04b", "#b5c95c"], 16, 14, 10, 71);
  for (const [x, y, height] of [
    [-9, -3, 30],
    [8, 7, 34],
    [9, -8, 27],
    [-6, 10, 32],
    [-10, 5, 26],
  ] as const) {
    limb(model, [x, y, 0], [x + 0.5, y, height + 3], 0.7, 0.6, "#8a9a45");
    blob(model, [x + 0.5, y, height - 2], [1.45, 1.45, 4.5], "#7a4a2e");
  }
  return model;
}

/** Seven broad fronds arching out of one heart, notched along both edges. */
function fern(): VoxelModel {
  const model = new VoxelModel();
  for (let i = 0; i < 7; i++) {
    const angle = (i * 2 * Math.PI) / 7;
    const top = i % 2 === 0 ? 11 : 15;
    for (let step = 0; step <= 60; step++) {
      const along = step / 60;
      const far = 1 + 11.5 * along;
      const z = Math.round(1 + top * Math.sin(along * 2.5));
      const isNotch = Math.floor(far) % 3 === 0;
      const width = (isNotch ? 1.2 : 3) * Math.sin(Math.PI * (along * 0.8 + 0.18));
      for (let side = -width; side <= width; side += 0.5) {
        const color = Math.abs(side) < 0.6 ? "#a6d857" : i % 2 === 0 ? "#38963c" : "#4fae4a";
        const x = Math.round(Math.cos(angle) * far - Math.sin(angle) * side);
        const y = Math.round(Math.sin(angle) * far + Math.cos(angle) * side);
        model.set(x, y, z, color);
      }
    }
  }
  return model;
}

function mushrooms(cap: Ramp): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, height, radius] of [
    [-3, 2, 13, 7.5],
    [6, -4, 7, 5],
    [6, 6, 5, 3.6],
  ] as const) {
    limb(model, [x, y, 0], [x, y, height], radius * 0.36, radius * 0.3, "#f3e6c8");
    const top: Vector = [x, y, height];
    blob(model, top, [radius, radius, radius * 0.75], LEAF);
    for (const [u, v, w] of model.positions()) {
      if (model.colorAt(u, v, w) === LEAF && w < height - 1) {
        model.remove(u, v, w);
      }
    }
    shade(model, LEAF, cap, { light: 0.55, shade: 0 });
    for (let spot = 0; spot < 6; spot++) {
      const angle = spot * 2.4 + x;
      const away = radius * (spot === 0 ? 0 : 0.72);
      const up = height + radius * 0.75 * Math.sqrt(1 - (away / radius) ** 2) - 0.5;
      blob(
        model,
        [x + Math.cos(angle) * away, y + Math.sin(angle) * away, up],
        [1.5, 1.5, 1],
        "#fff7e2",
      );
    }
  }
  return model;
}

const plant = (sheet: Omit<Prop, "family" | "footprint">): Prop => ({
  family: "Plantes",
  footprint: [1, 1],
  ...sheet,
});

export const PLANTS: readonly Prop[] = [
  plant({
    id: "buisson",
    name: "Buisson",
    note: "Deux boules de feuilles, celui qu'on coupe en chemin.",
    height: 0.5,
    wind: 0.025,
    build: () => bush(81, null),
  }),
  plant({
    id: "buisson-baies",
    name: "Buisson à Baies",
    note: "Le même, plus fourni, couvert de Baies Ceriz.",
    height: 0.5,
    wind: 0.025,
    build: () => bush(87, "#e8483f"),
  }),
  plant({
    id: "herbes",
    name: "Hautes herbes",
    note: "Des brins larges à pointe claire, pour remplacer ton herbe haute.",
    height: 0.5,
    wind: 0.08,
    stand: "inside",
    redone: "Les brins s'écartent sur la case occupée, et plus d'ombre du Pokémon à travers.",
    build: () => tuft(FRESH, 17, 17, 9.5, 91),
  }),
  plant({
    id: "herbes-seches",
    name: "Herbes sèches",
    note: "Plus hautes et plus fines, dorées : savane ou fin d'été.",
    height: 1,
    wind: 0.11,
    stand: "inside",
    redone: "Même chose : les brins s'écartent, l'ombre a disparu.",
    build: () => tuft(["#a07a35", "#d0a748", "#f4dc84"], 17, 25, 8, 95),
  }),
  plant({
    id: "fleurs",
    name: "Fleurs des prés",
    note: "Rouges, jaunes et blanches, au ras de l'herbe.",
    height: 0,
    wind: 0.05,
    stand: "on",
    build: () => flowers(["#f2554d", "#ffffff", "#ff9d3f"], 101),
  }),
  plant({
    id: "gracidees",
    name: "Gracidées",
    note: "Le tapis rose de Floraville.",
    height: 0,
    wind: 0.05,
    stand: "on",
    build: () => flowers(["#f48fc0", "#ffc4dd"], 107),
  }),
  plant({
    id: "tournesols",
    name: "Tournesols",
    note: "De grandes fleurs tournées vers le joueur, on s'y cache comme dans l'herbe.",
    height: 1.5,
    wind: 0.07,
    stand: "inside",
    build: sunflowers,
  }),
  plant({
    id: "roseaux",
    name: "Roseaux",
    note: "Le bord des mares et des marais.",
    height: 1.5,
    wind: 0.09,
    stand: "inside",
    build: reeds,
  }),
  plant({
    id: "fougere",
    name: "Fougère",
    note: "Des palmes en arc, pour la jungle et le sous-bois.",
    height: 0.5,
    wind: 0.05,
    stand: "inside",
    build: fern,
  }),
  plant({
    id: "champignons",
    name: "Champignons",
    note: "Trois chapeaux rouges à pois. Eux ne bougent pas.",
    height: 0.5,
    build: () => mushrooms(["#a8363a", "#e2504a", "#ff8a6b"]),
  }),
  plant({
    id: "champignons-lueur",
    name: "Champignons luisants",
    note: "Bleu-vert, comme dans les grottes et les bois enchantés.",
    height: 0.5,
    redone: "Pikachu te montre maintenant qu'on n'y entre pas.",
    build: () => mushrooms(["#2f7f92", "#46c1b8", "#aef5dc"]),
  }),
];
