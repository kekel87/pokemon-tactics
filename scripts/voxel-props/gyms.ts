import { CROWD_GROUPS, VoxelPart } from "../../packages/view-core/src/voxel-parts.js";
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { partOf } from "../voxel-parts.js";
import { blob, grain, limb, type Prop, type Ramp, shade } from "./kit.js";
import { GREYED_WOOD, IRON, plank, type Sheet, WOOD } from "./places.js";

const MATTER: VoxelColor = "#ff00ff";
const SLATE: Ramp = ["#4b4f63", "#727890", "#a2a9ba"];
const GOLD: Ramp = ["#a86f2a", "#e0a63c", "#ffd97a"];

const FLAME_FRAMES = 4;

/** An iron bowl on three legs, and a fire that leans one way then the other. */
function brazier(frame: number): VoxelModel {
  const model = new VoxelModel();
  for (let leg = 0; leg < 3; leg++) {
    const angle = -Math.PI / 2 + (leg * 2 * Math.PI) / 3;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 10, v * 10, 0.5], [u * 5, v * 5, 14], 1.7, 1.5, IRON[0]);
  }
  for (let z = 11; z <= 18; z++) {
    const radius = 5 + Math.sqrt(z - 10) * 2.1;
    const isRim = z === 18;
    blob(
      model,
      [0, 0, z + 0.5],
      [radius, radius, 0.6],
      isRim ? IRON[2] : z < 14 ? IRON[0] : IRON[1],
    );
  }
  blob(model, [0, 0, 19], [9, 9, 1.2], "#a8303a");
  const phase = (frame / FLAME_FRAMES) * 2 * Math.PI;
  for (const [x, y, height, wide, late] of [
    [0, 0, 24, 6, 0],
    [-5, -2, 14, 3.6, 2],
    [5, -3, 16, 3.6, 4],
    [2, 5, 15, 3.6, 1],
  ] as const) {
    const tall = height + Math.sin(phase + late) * 2.5;
    for (let step = 0; step < tall; step++) {
      const along = step / tall;
      const swing = Math.sin(phase + late + along * 3) * 2.4 * along;
      const radius = wide * (along < 0.25 ? 0.75 + along : 1.33 * (1 - along));
      const color =
        along < 0.28 ? "#ffc02e" : along < 0.55 ? "#ff9a2a" : along < 0.78 ? "#ff6a2a" : "#e8452f";
      blob(
        model,
        [x + swing, y, 19.5 + step],
        [Math.max(0.8, radius), Math.max(0.8, radius), 0.7],
        color,
      );
    }
  }
  return model;
}

const ARC_FRAMES = 4;

/** A copper coil under a steel ring; a spark jumps from it, never to the same side twice. */
function teslaCoil(frame: number): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 2], IRON[0]);
  model.box([-9, -9, 3], [8, 8, 5], "#f2c23a");
  model.box([-9, -9, 6], [8, 8, 6], "#ffe07a");
  for (let x = -9; x <= 8; x++) {
    for (const y of [-9, 8]) {
      for (let z = 3; z <= 5; z++) {
        if ((x + z + 30) % 6 < 3) {
          model.set(x, y, z, "#2f3242");
          model.set(y, x, z, "#2f3242");
        }
      }
    }
  }
  for (let z = 7; z <= 27; z++) {
    const isGroove = z % 3 === 0;
    const radius = isGroove ? 4.6 : 5.6;
    blob(
      model,
      [0, 0, z + 0.5],
      [radius, radius, 0.6],
      isGroove ? "#7a3f2a" : z % 3 === 1 ? "#c8743f" : "#f0a35e",
    );
  }
  blob(model, [0, 0, 32], [9.5, 9.5, 4], MATTER, 2.4);
  shade(model, MATTER, ["#6c7a92", "#aebaca", "#f2f6fa"], { rough: 0, light: 0.6 });
  const paths = [
    [
      [-9, -4, 32],
      [-13, -5, 27],
      [-10, -7, 22],
      [-12, -9, 15],
      [-9, -9, 7],
    ],
    [
      [4, -9, 32],
      [7, -12, 28],
      [4, -10, 22],
      [7, -12, 15],
      [5, -9, 7],
    ],
    [
      [9, 3, 32],
      [13, 4, 26],
      [10, 6, 21],
      [12, 8, 14],
      [9, 8, 7],
    ],
    [
      [-3, 9, 32],
      [-6, 12, 27],
      [-3, 10, 21],
      [-6, 12, 14],
      [-4, 9, 7],
    ],
  ] as const;
  const path = paths[frame % paths.length] ?? paths[0];
  for (let part = 0; part + 1 < path.length; part++) {
    const [from, to] = [path[part], path[part + 1]];
    if (from !== undefined && to !== undefined) {
      limb(model, from, to, 0.8, 0.8, "#fff04a");
    }
  }
  return model;
}

/** A leather bag on a chain, hung from a beam that has seen better days. */
function punchingBag(): VoxelModel {
  const model = new VoxelModel();
  plank(model, [-11, 5, 0], [10, 10, 2], 0, 3, GREYED_WOOD);
  plank(model, [-2, 6, 3], [1, 9, 44], 2, 9);
  plank(model, [-2, -7, 41], [1, 10, 44], 1, 14);
  limb(model, [0, 6, 30], [0, 0, 40], 1.4, 1.4, WOOD[1]);
  for (let z = 35; z <= 40; z++) {
    model.box(
      [z % 2 === 0 ? -1 : 0, -4, z],
      [z % 2 === 0 ? 0 : 0, -3, z],
      IRON[z % 2 === 0 ? 2 : 0],
    );
  }
  for (let z = 7; z <= 34; z++) {
    const isEnd = z < 9 || z > 32;
    const radius = isEnd ? 5.2 : 6;
    const isBand = z >= 17 && z <= 23;
    const isSeam = z === 16 || z === 24;
    blob(
      model,
      [0, -3.5, z + 0.5],
      [radius, radius, 0.6],
      isSeam ? "#7a2530" : isBand ? "#f4efe0" : z > 32 ? "#ff7d62" : "#d8433c",
    );
  }
  // Two strips of tape over a tear.
  model.box([-3, -10, 27], [2, -9, 28], "#f0dcae");
  model.box([-1, -10, 25], [0, -9, 30], "#f0dcae");
  return model;
}

/** A drum nobody should have opened: it overflows. */
function toxicDrum(): VoxelModel {
  const model = new VoxelModel();
  const goo: VoxelColor = "#b45be0";
  for (const [x, y, wide, deep] of [
    [-3, -8, 8, 4],
    [5, -8, 6, 3.5],
    [-8, -4, 4, 4],
  ] as const) {
    blob(model, [x, y, 0], [wide, deep, 1.6], goo);
  }
  for (const [x, y, size] of [
    [-5, -9, 2],
    [2, -9, 1.5],
    [8, -8, 1.8],
  ] as const) {
    blob(model, [x, y, 1.5], [size, size, size], "#e3a4ff");
  }
  const stave = (far: number, along: number, angle: number): VoxelColor => {
    const isHoop = along === 0 || along === 21 || along === 7 || along === 14;
    const isPlate = along > 7 && along < 14;
    const strip = Math.floor(((angle + Math.PI) * 8) / Math.PI) % 2 === 0;
    return isHoop
      ? "#4f3a78"
      : isPlate
        ? strip
          ? "#ffd44f"
          : "#2f2838"
        : far > 5 && grain(Math.floor(angle * 4), along >> 2, 4) > 0.75
          ? "#9a72d8"
          : "#7d55bd";
  };
  for (let along = 0; along <= 21; along++) {
    const radius = along % 7 === 0 ? 6.8 : 6.2;
    for (let u = -7; u <= 6; u++) {
      for (let v = -7; v <= 6; v++) {
        const far = Math.hypot(u + 0.5, v + 0.5);
        if (far > radius) {
          continue;
        }
        const color = stave(far, along, Math.atan2(v + 0.5, u + 0.5));
        const lid = far > 5 ? "#4f3a78" : along === 21 ? "#a98ae0" : color;
        model.set(u + 4, v + 4, along, along === 21 ? lid : color);
      }
    }
  }
  // A thick drip down its side.
  for (const [x, low] of [
    [1, 9],
    [5, 13],
    [8, 6],
  ] as const) {
    limb(model, [x, -2.6, 22], [x, -2.8, low], 1.3, 1.5, goo);
  }
  blob(model, [4, 3, 22], [5.4, 5.6, 1.3], goo);
  blob(model, [6, 5, 23], [2, 2, 2], "#e3a4ff");
  return model;
}

/** An anvil on its block, a hammer left across it. */
function anvil(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 0; z <= 10; z++) {
    for (let x = -9; x <= 8; x++) {
      for (let y = -9; y <= 8; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (far <= 8.6) {
          const isHoop = z === 3 || z === 8;
          const strip = Math.floor(((Math.atan2(y, x) + Math.PI) * 9) / Math.PI);
          const ring = Math.floor(far) % 3 === 2 ? "#c98f55" : "#ecc787";
          model.set(
            x,
            y,
            z,
            z === 10 ? ring : isHoop && far > 7 ? IRON[0] : (WOOD[strip % 3] ?? WOOD[1]),
          );
        }
      }
    }
  }
  const steel: Ramp = ["#434b5e", "#6f7d94", "#c4d0dc"];
  model.box([-7, -5, 11], [6, 4, 13], MATTER);
  model.box([-4, -3, 14], [3, 2, 17], MATTER);
  model.box([-8, -4, 18], [7, 3, 23], MATTER);
  model.box([-6, -4, 17], [5, 3, 17], MATTER);
  // The horn, round and pointed.
  for (let x = -16; x < -8; x++) {
    const reach = ((x + 17) / 8) * 3.6;
    blob(
      model,
      [x + 0.5, -0.5, 23.5 - reach],
      [0.8, Math.max(0.8, reach), Math.max(0.8, reach)],
      MATTER,
    );
  }
  shade(model, MATTER, steel, { rough: 0, light: 0.35, shade: -0.2 });
  model.box([-8, -4, 23], [7, 3, 23], steel[2]);
  limb(model, [-5, -6, 25], [6, 3, 25], 0.9, 0.9, "#b9824c");
  model.box([2, 0, 24], [6, 6, 27], IRON[0]);
  model.box([2, 0, 27], [6, 6, 27], IRON[2]);
  return model;
}

/** A windsock full of wind: rings of red and white that narrow away from the pole. */
function windsock(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [6, 6, 2.6], SLATE[1], 3);
  limb(model, [0, 0, 2], [0, 0, 46], 1.5, 1.2, "#e8ecee");
  for (const z of [10, 11, 12, 24, 25, 26]) {
    blob(model, [0, 0, z], [1.9, 1.9, 0.7], "#e2453c");
  }
  blob(model, [0, 0, 47], [1.9, 1.9, 1.9], "#ffd75e");
  for (let along = 0; along <= 23; along++) {
    const isRed = Math.floor(along / 5) % 2 === 0;
    const radius = 6 - along * 0.13;
    const [cx, cz] = [2.5 + along, 38 - (along / 23) ** 2 * 5];
    for (let y = -7; y <= 6; y++) {
      for (let w = -7; w <= 7; w++) {
        const far = Math.hypot(y + 0.5, w);
        if (far > radius || (far < radius - 1.6 && (along < 2 || along > 21))) {
          continue;
        }
        const isTop = w > radius * 0.45;
        const isUnder = w < -radius * 0.45;
        const ramp = isRed
          ? (["#a83038", "#e2453c", "#ff7d62"] as const)
          : (["#b9c4d4", "#f0f2f4", "#ffffff"] as const);
        model.set(
          Math.floor(cx),
          y,
          Math.round(cz + w),
          isTop ? ramp[2] : isUnder ? ramp[0] : ramp[1],
        );
      }
    }
  }
  return model;
}

/** A hive of coiled straw on a stool, honey running from its door. */
function beehive(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y] of [
    [-8, -8],
    [6, -8],
    [-8, 6],
    [6, 6],
  ] as const) {
    plank(model, [x, y, 0], [x + 1, y + 1, 6], 2, x + y + 30);
  }
  plank(model, [-11, -11, 7], [10, 10, 9], 0, 6);
  for (let coil = 0; coil < 7; coil++) {
    const radius = [9.6, 10, 9.8, 9, 7.6, 5.6, 3][coil] ?? 3;
    const z = 11.5 + coil * 3;
    blob(model, [0, 0, z - 1], [radius - 0.8, radius - 0.8, 1], "#9c6a26");
    blob(model, [0, 0, z + 0.5], [radius, radius, 1.5], MATTER, 3);
  }
  shade(model, MATTER, ["#c98f35", "#edbd4f", "#ffe28a"], { rough: 0.5, light: 0.35, shade: -0.2 });
  // The door, and the honey.
  for (let x = -3; x <= 2; x++) {
    for (let z = 10; z <= 16; z++) {
      if (z < 14 || Math.hypot(x + 0.5, z - 13.5) < 3) {
        model.box([x, -10, z], [x, -8, z], "#4a2f22");
      }
    }
  }
  for (const [x, low] of [
    [-6, 6],
    [4, 4],
    [7, 7],
  ] as const) {
    limb(model, [x, -9, 10.5], [x, -11.4, 10], 1.6, 1.6, "#ff9f2a");
    limb(model, [x, -11.6, 10], [x, -11.6, low], 1.3, 1.6, "#ffb43c");
  }
  // Three workers around it.
  for (const [x, y, z] of [
    [-9, -9, 27],
    [7, -9, 30],
    [10, 2, 21],
  ] as const) {
    model.box([x, y, z], [x + 3, y + 1, z + 2], "#ffd23c");
    model.box([x + 1, y, z], [x + 1, y + 1, z + 2], "#2f2838");
    model.box([x + 3, y, z], [x + 3, y + 1, z + 2], "#2f2838");
    model.box([x + 1, y, z + 3], [x + 2, y + 1, z + 4], "#e6faff");
  }
  return model;
}

/** A crystal ball held by three claws, a swirl asleep inside. */
function crystalBall(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [10, 10, 2], MATTER, 6);
  blob(model, [0, 0, 4], [7, 7, 2.4], MATTER, 4);
  limb(model, [0, 0, 5], [0, 0, 13], 3.2, 2.6, MATTER);
  blob(model, [0, 0, 14.5], [6, 6, 2], MATTER, 3);
  for (let claw = 0; claw < 4; claw++) {
    const angle = (claw * Math.PI) / 2 + Math.PI / 4;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 5, v * 5, 14], [u * 9.5, v * 9.5, 19], 1.6, 1.4, MATTER);
    limb(model, [u * 9.5, v * 9.5, 19], [u * 9.4, v * 9.4, 23], 1.4, 0.8, MATTER);
  }
  shade(model, MATTER, GOLD, { rough: 0, light: 0.45 });
  const centre = 25;
  for (let x = -10; x <= 9; x++) {
    for (let y = -10; y <= 9; y++) {
      for (let z = centre - 10; z <= centre + 10; z++) {
        const [u, v, w] = [x + 0.5, y + 0.5, z - centre];
        const far = Math.hypot(u, v, w);
        if (far > 9.3 || (model.has(x, y, z) && far > 8.6)) {
          continue;
        }
        const swirl = Math.sin(Math.atan2(v, u) * 2 + w * 0.55);
        const isShine = Math.hypot(u + 5, v + 5, w - 5.5) < 2.7;
        const color = isShine
          ? "#ffffff"
          : swirl > 0.72
            ? "#ffb8ee"
            : w > 4
              ? "#d68cf0"
              : w > -3
                ? "#a960dc"
                : "#7440b8";
        model.set(x, y, z, color);
      }
    }
  }
  return model;
}

/** A scaled egg as big as a trainer's pack, in a nest of claws and gold. */
function dragonEgg(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [11, 11, 3], MATTER, 5);
  shade(model, MATTER, SLATE, { rough: 0.3 });
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.4;
    const far = 7.5 + grain(i, 1, 2) * 2.5;
    blob(
      model,
      [Math.cos(angle) * far, Math.sin(angle) * far, 4],
      [1.8, 1.8, 1.4],
      i % 3 === 0 ? GOLD[2] : GOLD[1],
    );
  }
  for (let claw = 0; claw < 4; claw++) {
    const angle = (claw * Math.PI) / 2;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 10, v * 10, 2], [u * 11, v * 11, 9], 2, 1.5, SLATE[0]);
    limb(model, [u * 11, v * 11, 9], [u * 9, v * 9, 14], 1.4, 0.7, "#f4efe0");
  }
  const [bottom, top] = [3, 31];
  for (let z = bottom; z <= top; z++) {
    const along = (z - bottom) / (top - bottom);
    const radius =
      10 * Math.sqrt(Math.max(0, 1 - ((along - 0.4) / (along < 0.4 ? 0.52 : 0.62)) ** 2));
    for (let x = -10; x <= 9; x++) {
      for (let y = -10; y <= 9; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (far > radius) {
          continue;
        }
        // Overlapping scales: each row shifted by half a scale, dark at the seam, lit at the tip.
        const row = Math.floor((z - bottom) / 6);
        const inRow = (z - bottom) % 6;
        const around =
          ((Math.atan2(y + 0.5, x + 0.5) / (2 * Math.PI)) * 8 + (row % 2) * 0.5 + 20) % 1;
        const edge = Math.abs(around - 0.5) * 6;
        const isSeam = inRow >= edge && inRow < edge + 1;
        const isTip = inRow > edge + 3;
        const color = isSeam ? "#40389c" : isTip ? "#b3adff" : "#7d74e6";
        model.set(x, y, z, color);
      }
    }
  }
  return model;
}

type GymSheet = Omit<Sheet, "family" | "footprint" | "place"> & { readonly type: string };

const gym = ({ type, ...sheet }: GymSheet): Sheet => ({
  family: "Mobilier",
  footprint: [1, 1],
  place: `Arènes de type ${type}`,
  ...sheet,
});

/** One small thing per type of Gym, for those the rest of the lot does not already dress. */
export const GYMS: readonly Sheet[] = [
  gym({
    id: "arene-feu",
    name: "Brasero",
    type: "Feu",
    ground: "paving",
    note: "Une vasque de fer sur trois pieds, les flammes dansent.",
    height: 1.5,
    frames: FLAME_FRAMES,
    build: brazier,
  }),
  gym({
    id: "arene-bobine",
    name: "Bobine",
    type: "Électrik",
    ground: "paving",
    note: "Du cuivre enroulé, un anneau d'acier, un arc qui saute d'un côté puis de l'autre.",
    height: 1.5,
    frames: ARC_FRAMES,
    build: teslaCoil,
  }),
  gym({
    id: "arene-combat",
    name: "Sac de frappe",
    type: "Combat",
    ground: "wood",
    note: "Pendu à une potence, rafistolé au ruban.",
    height: 2,
    build: punchingBag,
  }),
  gym({
    id: "arene-poison",
    name: "Fût toxique",
    type: "Poison",
    ground: "paving",
    note: "Il déborde. Une flaque violette bulle devant.",
    height: 1,
    build: toxicDrum,
  }),
  gym({
    id: "arene-acier",
    name: "Enclume",
    type: "Acier",
    ground: "paving",
    note: "Sur son billot cerclé de fer, le marteau posé dessus.",
    height: 1,
    build: anvil,
  }),
  gym({
    id: "arene-vol",
    name: "Manche à air",
    type: "Vol",
    ground: "paving",
    note: "Rouge et blanche, gonflée. Elle dépasse un peu sur la case voisine, en hauteur.",
    height: 2,
    build: windsock,
  }),
  gym({
    id: "arene-insecte",
    name: "Ruche",
    type: "Insecte",
    ground: "grass",
    note: "En paille tressée, du miel plein la planche et trois abeilles autour.",
    height: 1.5,
    build: beehive,
  }),
  gym({
    id: "arene-psy",
    name: "Boule de cristal",
    type: "Psy",
    ground: "paving",
    note: "Tenue par quatre griffes dorées, une brume rose dedans.",
    height: 1.5,
    build: crystalBall,
  }),
  gym({
    id: "arene-dragon",
    name: "Œuf de dragon",
    type: "Dragon",
    ground: "paving",
    note: "Couvert d'écailles, dans un nid de griffes et de pièces d'or.",
    height: 1.5,
    build: dragonEgg,
  }),
];

/** What a stadium is made of, for any arena to take: stands with their crowd, gates, masts, banners. */
const CONCRETE: Ramp = ["#5d6479", "#7f879b", "#a3aab8"];
const STEEL: Ramp = ["#39404f", "#59657a", "#8c9bad"];
const RED: Ramp = ["#96313a", "#cf4a44", "#f07a5c"];
const BLUE: Ramp = ["#2b4a8a", "#3f72bd", "#6ba2de"];
export const CREAM: VoxelColor = "#ece3cc";
const INK: VoxelColor = "#2f3242";
const SHIRTS: readonly VoxelColor[] = ["#e2504a", "#f2c14e", "#5fb6e8", "#7ccf7a", "#b48be0"];
const HAIRS: readonly VoxelColor[] = ["#5a3a2a", "#2f2c3a", "#c98a3c", "#a4482f", "#e0c070"];
const SKINS: readonly VoxelColor[] = ["#f6cfa8", "#d99f6f", "#8f5d3d"];

/** One seated person, 9 voxels wide, 12 with both arms up: the same crowd in every arena. */
export function spectator(
  model: VoxelModel,
  [x, y, z]: Vector,
  seed: number,
  shirts: readonly VoxelColor[] = SHIRTS,
): void {
  const ink = "#35405a";
  const pick = (list: readonly VoxelColor[], salt: number): VoxelColor =>
    list[Math.floor(grain(seed, salt, 5) * list.length)] ?? ink;
  const group = VoxelPart.Crowd + (seed % CROWD_GROUPS);
  const shirt = partOf(pick(shirts, 1), group);
  const skin = partOf(pick(SKINS, 3), group);
  const eye = partOf(ink, group);
  model.box([x - 4, y - 2, z], [x + 3, y + 2, z + 7], shirt);
  model.box([x - 4, y - 5, z], [x + 3, y - 3, z + 2], eye);
  blob(model, [x, y, z + 12], [4.4, 4, 4.6], partOf(pick(HAIRS, 2), group));
  model.box([x - 3, y - 4, z + 9], [x + 2, y - 3, z + 13], skin);
  model.box([x - 2, y - 4, z + 11], [x - 2, y - 4, z + 11], eye);
  model.box([x + 1, y - 4, z + 11], [x + 1, y - 4, z + 11], eye);
  if (grain(seed, 7, 1) > 0.7) {
    // Arms up.
    model.box([x - 6, y - 1, z + 5], [x - 5, y, z + 15], shirt);
    model.box([x + 4, y - 1, z + 5], [x + 5, y, z + 15], shirt);
  }
}

const TIERS = 4;
const TIER_DEPTH = 17;
const TIER_RISE = 13;

/** Three cells of terraces: a painted wall towards the court, four rows of seats, a crowd. */
function stand(team: Ramp, seed: number): VoxelModel {
  const model = new VoxelModel();
  for (let tier = 0; tier < TIERS; tier++) {
    const front = -36 + tier * TIER_DEPTH;
    const top = 15 + tier * TIER_RISE;
    model.box([-36, front, 0], [35, 35, top], CONCRETE[1]);
    model.box([-36, front, top], [35, front + 4, top], CONCRETE[2]);
    model.box([-36, front, top - 3], [35, front, top - 1], CONCRETE[0]);
    // A bench over the whole width, but for the stairs.
    model.box([-36, front + 9, top + 1], [35, front + 14, top + 3], team[1]);
    model.box([-36, front + 13, top + 4], [35, front + 14, top + 7], team[0]);
    model.box([-4, front + 5, top + 1], [3, front + 16, top + 7], CONCRETE[1]);
    for (let step = 0; step < 3; step++) {
      model.box(
        [-4, front + 5 + step * 4, top + 1],
        [3, front + 16, top + 3 + step * 4],
        CONCRETE[2],
      );
    }
    // Half the crowd wears the colours of its side.
    const shirts = [...SHIRTS, team[2], team[1], team[2], CREAM];
    for (const [seat, x] of [-30, -20, -10, 10, 20, 30].entries()) {
      if (grain(seat, tier, seed) < 0.82) {
        spectator(model, [x, front + 11, top + 4], seed * 100 + tier * 41 + seat, shirts);
      }
    }
  }
  model.box([-36, -36, 0], [35, -36, 2], INK);
  model.box([-36, -36, 3], [35, -36, 11], team[1]);
  model.box([-36, -36, 6], [35, -36, 8], CREAM);
  const crown = 15 + (TIERS - 1) * TIER_RISE;
  model.box([-36, 34, crown], [35, 35, crown + 13], team[0]);
  model.box([-36, 33, crown + 14], [35, 35, crown + 15], GOLD[1]);
  return model;
}

/** The ball of the League, drawn flat: `put` receives every point of a disc of this radius. */
function badge(radius: number, put: (u: number, v: number, color: VoxelColor) => void): void {
  for (let u = -radius; u < radius; u++) {
    for (let v = -radius; v < radius; v++) {
      const far = Math.hypot(u + 0.5, v + 0.5);
      if (far > radius) {
        continue;
      }
      const isLine = far > radius - 1.6 || Math.abs(v + 0.5) < radius * 0.14;
      const heart = radius * 0.32;
      const color =
        far < heart - 1.4 ? CREAM : far < heart || isLine ? INK : v >= 0 ? RED[1] : CREAM;
      put(u, v, color);
    }
  }
}

/** Two masts and a long pennant with the ball of the League. */
function banner(team: Ramp): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -5, 0], [9, 4, 5], CONCRETE[0]);
  model.box([-9, -4, 6], [8, 3, 7], CONCRETE[2]);
  for (const x of [-9, 8]) {
    model.box([x - 1, -1, 8], [x, 0, 104], STEEL[1]);
    blob(model, [x, 0, 107], [2.4, 2.4, 2.4], GOLD[1]);
  }
  model.box([-10, -1, 100], [8, 0, 101], STEEL[2]);
  for (let x = -7; x <= 6; x++) {
    const tail = 30 + Math.round(Math.abs(x + 0.5) * 1.4);
    for (let z = tail; z < 100; z++) {
      const isHem = x === -7 || x === 6 || z < tail + 3 || z > 96;
      const wave = z % 24 < 12 ? team[1] : team[0];
      model.box([x, -1, z], [x, 0, z], isHem ? GOLD[2] : wave);
    }
  }
  for (const y of [-2, 1]) {
    badge(6, (u, v, color) => model.set(u, y, 74 + v, color));
  }
  return model;
}

/** A lattice mast, six cubes high, two rows of lamps aimed at the court. */
function mast(): VoxelModel {
  const model = new VoxelModel();
  model.box([-13, -13, 0], [12, 12, 8], CONCRETE[0]);
  model.box([-12, -12, 9], [11, 11, 10], CONCRETE[2]);
  const top = 122;
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    limb(model, [x * 8, y * 8, 10], [x * 4, y * 4, top], 1.5, 1.5, STEEL[1]);
  }
  for (let part = 0; part < 7; part++) {
    const [low, high] = [12 + part * 16, 12 + (part + 1) * 16];
    const [wide, narrow] = [8 - part * 0.57, 8 - (part + 1) * 0.57];
    const way = part % 2 === 0 ? 1 : -1;
    for (const side of [-1, 1]) {
      limb(
        model,
        [-wide * way, side * wide, low],
        [narrow * way, side * narrow, high],
        0.8,
        0.8,
        STEEL[2],
      );
      limb(
        model,
        [side * wide, wide * way, low],
        [side * narrow, -narrow * way, high],
        0.8,
        0.8,
        STEEL[2],
      );
    }
  }
  model.box([-22, -4, top], [21, 3, top + 26], STEEL[0]);
  model.box([-22, 4, top + 2], [21, 5, top + 24], STEEL[1]);
  for (let row = 0; row < 2; row++) {
    for (let lamp = 0; lamp < 4; lamp++) {
      const [x, z] = [-16.5 + lamp * 11, top + 6.5 + row * 13];
      blob(model, [x, -4.5, z], [4.8, 2, 4.8], GOLD[1], 2.6);
      blob(model, [x, -5.6, z], [3.6, 1.6, 3.6], "#fff0b0", 2.6);
    }
  }
  return model;
}

/** The big screen: the ball of the League between the two sides. */
function scoreboard(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-40, 36]) {
    model.box([x, -3, 0], [x + 3, 2, 70], STEEL[1]);
    model.box([x - 2, -6, 0], [x + 5, 5, 5], CONCRETE[0]);
  }
  model.box([-56, -6, 70], [55, 5, 128], STEEL[0]);
  model.box([-56, -7, 126], [55, 6, 129], GOLD[1]);
  model.box([-56, -7, 68], [55, 6, 70], GOLD[0]);
  model.box([-52, -7, 74], [51, -7, 122], "#1f2740");
  model.box([-52, 6, 74], [51, 6, 122], CONCRETE[1]);
  for (const [from, to, tones] of [
    [-50, -20, BLUE],
    [19, 49, RED],
  ] as const) {
    model.box([from, -7, 76], [to, -7, 120], tones[0]);
    for (let bar = 0; bar < 6; bar++) {
      const z = 81 + bar * 6;
      const long = 12 + Math.round(grain(bar, from, 3) * 14);
      model.box([from + 3, -8, z], [from + 3 + long, -8, z + 2], tones[2]);
    }
  }
  badge(17, (u, v, color) => model.set(u, -8, 98 + v, color));
  badge(17, (u, v, color) => model.set(-u - 1, 7, 98 + v, color));
  return model;
}

/** The way in: two pillars, a dark tunnel, a lintel with the colours of the side. */
function gate(team: Ramp): VoxelModel {
  const model = new VoxelModel();
  model.box([-36, -20, 0], [35, 35, 58], CONCRETE[1]);
  model.box([-36, -20, 58], [35, 35, 60], CONCRETE[2]);
  // The colours go all the way round: the back is seen as often as the front.
  model.box([-36, -20, 42], [35, 35, 56], team[1]);
  model.box([-36, -20, 41], [35, 35, 42], GOLD[1]);
  model.box([-36, -20, 56], [35, 35, 57], GOLD[1]);
  for (let pillar = -36; pillar <= 28; pillar += 16) {
    model.box([pillar, 36, 0], [pillar + 7, 37, 40], CONCRETE[2]);
  }
  model.box([-10, 36, 0], [9, 36, 32], team[0]);
  model.box([-36, -22, 42], [35, -21, 56], team[1]);
  model.box([-36, -23, 55], [35, -21, 57], GOLD[1]);
  model.box([-36, -23, 41], [35, -21, 43], GOLD[1]);
  for (let x = -16; x < 16; x++) {
    const arch = 36 - Math.round((Math.abs(x + 0.5) / 16) ** 3 * 10);
    for (let z = 0; z <= arch; z++) {
      for (let y = -20; y < 12; y++) {
        model.remove(x, y, z);
      }
      model.set(x, 12, z, "#232738");
    }
    model.box([x, -20, 0], [x, 11, 0], x === -16 || x === 15 ? GOLD[0] : team[0]);
  }
  for (const x of [-30, 22]) {
    model.box([x, -26, 0], [x + 7, -21, 40], CONCRETE[2]);
    model.box([x - 1, -27, 0], [x + 8, -21, 5], CONCRETE[0]);
    model.box([x - 1, -27, 38], [x + 8, -21, 41], GOLD[1]);
  }
  badge(9, (u, v, color) => model.set(u, -24, 50 + v, color));
  badge(9, (u, v, color) => model.set(u, -23, 50 + v, color));
  badge(9, (u, v, color) => model.set(u, 36, 50 + v, color));
  return model;
}

/** A stone tub of flowers, low enough to see over. */
function planter(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 9], CONCRETE[1]);
  model.box([-11, -11, 8], [10, 10, 9], CONCRETE[2]);
  model.box([-11, -11, 0], [10, 10, 1], CONCRETE[0]);
  for (let bush = 0; bush < 9; bush++) {
    const [x, y] = [(bush % 3) * 6 - 6, Math.floor(bush / 3) * 6 - 6];
    blob(model, [x, y, 11], [4.6, 4.6, 3.6], bush % 2 === 0 ? "#3f8a48" : "#5fae4a");
    const petal = bush % 2 === 0 ? RED[2] : GOLD[2];
    model.box([x - 1, y - 1, 14], [x, y, 15], petal);
    model.box([x + 2, y + 1, 13], [x + 3, y + 2, 14], petal);
  }
  return model;
}

const arena = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `arene-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
});

export const ARENA: readonly Prop[] = [
  arena("bac", "Bac à fleurs", 0.5, planter),
  arena("mat", "Projecteurs", 6, mast),
  arena("ecran", "Grand écran", 5, scoreboard),
  arena("tribune-rouge", "Tribune rouge", 3, () => stand(RED, 4)),
  arena("tribune-bleue", "Tribune bleue", 3, () => stand(BLUE, 9)),
  arena("banniere-rouge", "Bannière rouge", 4, () => banner(RED)),
  arena("banniere-bleue", "Bannière bleue", 4, () => banner(BLUE)),
  arena("porte-rouge", "Entrée rouge", 2.5, () => gate(RED)),
  arena("porte-bleue", "Entrée bleue", 2.5, () => gate(BLUE)),
];
