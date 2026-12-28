import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import {
  blob,
  grain,
  limb,
  type Prop,
  paintBark,
  type Ramp,
  randomOf,
  trunk,
} from "../../../voxel-props/kit.js";
import {
  type Cells,
  type Ground,
  isScattered,
  kit,
  type MapSheet,
  rectangle,
} from "../../map-kit.js";

const WOOD: VoxelColor = "#ff00fe";
const OAK: Ramp = ["#1d4d38", "#2f6f3f", "#5c9a48"];
const YOUNG: Ramp = ["#22593a", "#3a7c40", "#6da54a"];
const ELDER: Ramp = ["#28553a", "#43803f", "#7fae4c"];
const BARK: Ramp = ["#43302a", "#654634", "#876346"];
const MOSS: Ramp = ["#3c6536", "#55823c", "#7ba048"];
const PLANK: Ramp = ["#5a3b2c", "#80573a", "#a87b4e"];
const STONE: Ramp = ["#5b6462", "#7d8780", "#a0a894"];

const WIDTH = 28;
const HEIGHT = 15;

/** A ball drawn by blocks of two voxels: a quarter of the faces, and leaves that read as leaves. */
function puff(
  model: VoxelModel,
  [x, y, z]: readonly [number, number, number],
  [wide, tall]: readonly [number, number],
  color: VoxelColor,
): void {
  const from = (centre: number, half: number): number => Math.floor((centre - half) / 2) * 2;
  for (let u = from(x, wide); u <= x + wide; u += 2) {
    for (let v = from(y, wide); v <= y + wide; v += 2) {
      for (let w = Math.max(0, from(z, tall)); w <= z + tall; w += 2) {
        if (Math.hypot((u + 1 - x) / wide, (v + 1 - y) / wide, (w + 1 - z) / tall) <= 1) {
          model.box([u, v, w], [u + 1, v + 1, w + 1], color);
        }
      }
    }
  }
}

/** A cushion of leaves made of big tufts, each lit on top and dark below: few faces, read from afar. */
function crown(
  model: VoxelModel,
  [x, y, z]: readonly [number, number, number],
  [wide, tall]: readonly [number, number],
  ramp: Ramp,
  seed: number,
): void {
  const random = randomOf(seed);
  const tufts = Array.from({ length: 15 }, (_, index) => {
    const lift = 1 - (2 * (index + 0.5)) / 15;
    const angle = index * 2.39996 + random() * 0.6;
    const ring = Math.sqrt(1 - lift * lift) * 0.62;
    const size = wide * (0.4 + random() * 0.1);
    const at = [
      x + Math.cos(angle) * ring * wide,
      y + Math.sin(angle) * ring * wide,
      z + lift * tall * 0.6,
    ] as const;
    return { at, size };
  }).sort((a, b) => a.at[2] - b.at[2]);
  puff(model, [x, y, z], [wide * 0.72, tall * 0.72], ramp[0]);
  for (const { at, size } of tufts) {
    const [u, v, w] = at;
    puff(model, at, [size, size * 0.72], ramp[0]);
    puff(model, [u, v, w + size * 0.14], [size, size * 0.62], ramp[1]);
    puff(model, [u, v, w + size * 0.42], [size * 0.74, size * 0.36], ramp[2]);
  }
}

/** Moss on what the bark offers to the rain. */
function mossy(model: VoxelModel, seed: number, top: number): void {
  model.paint((x, y, z) => {
    const isBark = BARK.includes(model.colorAt(x, y, z) ?? WOOD);
    const isTop = !model.has(x, y, z + 1) || !model.has(x, y, z + 2);
    if (!isBark || !isTop || z > top || grain(x >> 2, y >> 2, seed) < 0.25) {
      return null;
    }
    return MOSS[grain(x >> 2, y >> 2, seed + 1) < 0.5 ? 1 : 2];
  });
}

/** An old oak of the edge: a short thick trunk, forked, and a wide flat head. */
function oak(seed: number): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(seed);
  trunk(model, 58, 9, WOOD, { seed, roots: 6 });
  const boughs = [0, 1, 2, 3].map((index) => {
    const angle = index * 1.57 + random() * 0.8;
    const reach = index === 3 ? 4 : 20;
    return {
      at: [Math.cos(angle) * reach, Math.sin(angle) * reach, 74 + index * 9] as const,
      seed: seed + index,
    };
  });
  for (const bough of boughs) {
    limb(model, [0, 0, 44], bough.at, 5.5, 3, WOOD);
  }
  paintBark(model, WOOD, BARK, seed);
  mossy(model, seed, 50);
  for (const bough of boughs) {
    crown(model, bough.at, [25, 17], OAK, bough.seed);
  }
  return model;
}

/** What grows between the old ones. */
function youngOak(seed: number): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 34, 4.2, WOOD, { seed, roots: 4 });
  paintBark(model, WOOD, BARK, seed);
  crown(model, [2, 0, 44], [19, 14], YOUNG, seed);
  crown(model, [-2, 1, 58], [13, 11], YOUNG, seed + 1);
  return model;
}

/** The oldest one, nine cubes high, its roots around the shrine like two arms. */
function elder(): VoxelModel {
  const model = new VoxelModel();
  trunk(model, 118, 21, WOOD, { seed: 5, roots: 0 });
  const roots = [
    [-38, -62, 11],
    [40, -60, 11],
    [-58, -18, 9],
    [60, -12, 9],
    [-34, 34, 9],
    [36, 36, 9],
  ] as const;
  for (const [x, y, radius] of roots) {
    const knee = [x * 0.55, y * 0.5, 16] as const;
    limb(model, [x * 0.18, y * 0.18, 44], knee, 15, radius, WOOD);
    limb(model, knee, [x, y, 1], radius, 4, WOOD);
  }
  const boughs = [
    [-52, -8, 128, 38],
    [50, 6, 136, 38],
    [-10, 44, 142, 38],
    [8, -40, 150, 36],
    [-26, 6, 172, 38],
    [24, 10, 180, 36],
  ] as const;
  for (const [x, y, z] of boughs) {
    limb(model, [0, 0, 92], [x, y, z], 12, 6, WOOD);
  }
  paintBark(model, WOOD, BARK, 5);
  mossy(model, 5, 110);
  // A hollow above the shrine, with a faint light in it.
  blob(model, [0, -21, 66], [9, 5, 13], "#241a20");
  blob(model, [0, -22, 62], [4.5, 5, 6], "#c9d86a");
  for (const [index, [x, y, z, wide]] of boughs.entries()) {
    crown(model, [x, y, z], [wide, 25], ELDER, 50 + index);
  }
  return model;
}

/** The shrine of the guardian of the forest: a chest of old wood under a roof grown with moss. */
function shrine(): VoxelModel {
  const model = new VoxelModel();
  model.box([-22, -20, 0], [21, 19, 3], STONE[0]);
  model.box([-20, -18, 4], [19, 17, 6], STONE[1]);
  model.box([-9, -26, 0], [8, -19, 2], STONE[2]);
  for (let x = -13; x <= 12; x++) {
    model.box([x, -10, 7], [x, 11, 29], PLANK[((x + 13) >> 2) % 2 === 0 ? 0 : 1]);
  }
  for (const x of [-15, 12]) {
    model.box([x, -13, 7], [x + 2, -11, 31], PLANK[2]);
    model.box([x, 10, 7], [x + 2, 12, 31], PLANK[2]);
  }
  // The open doors, and what one leaves there.
  model.box([-6, -11, 9], [5, -9, 23], "#2a1c22");
  model.box([-3, -11, 9], [2, -10, 15], "#e7c65a");
  model.box([-2, -11, 16], [1, -10, 18], "#f6e79a");
  model.box([-8, -12, 9], [-7, -10, 24], PLANK[2]);
  model.box([6, -12, 9], [7, -10, 24], PLANK[2]);
  for (let x = -23; x <= 22; x++) {
    // The ridge rises at both ends, and so do the eaves.
    const lift = Math.round((Math.abs(x + 0.5) / 23) ** 3 * 4);
    for (let y = -20; y <= 19; y++) {
      const away = Math.abs(y + 0.5);
      const bend = Math.round(48 - away * 1.15 + (away / 20) ** 3 * 6) + lift;
      const isEdge = Math.abs(x + 0.5) > 21 || away > 18.5;
      const isMossy = grain(x >> 3, y >> 2, 6) < 0.55;
      const tone = isEdge ? PLANK[2] : MOSS[isMossy ? 1 : ((y + 20) >> 2) % 2 === 0 ? 0 : 1];
      model.box([x, y, bend - 3], [x, y, bend], tone);
    }
  }
  model.box([-24, -2, 49], [23, 1, 53], PLANK[0]);
  // A rope with paper streamers across the front.
  for (let x = -14; x <= 13; x++) {
    const sag = Math.round(((x + 0.5) / 14) ** 2 * 3);
    model.box([x, -15, 25 + sag], [x, -14, 27 + sag], "#d8bd7c");
    if ((x + 14) % 9 < 3 && Math.abs(x) < 13) {
      model.box([x, -15, 19 + sag], [x, -15, 24 + sag], "#ded6bd");
    }
  }
  return model;
}

/** An oak that fell across the way, hollow, four cells long. */
function fallen(): VoxelModel {
  const model = new VoxelModel();
  for (let y = -46; y <= 45; y++) {
    const radius = 11.5 - (y + 46) * 0.018 + Math.sin(y * 0.22) * 0.5;
    for (let x = -12; x <= 11; x++) {
      for (let z = 0; z <= 23; z++) {
        const away = Math.hypot(x + 0.5, z - 10.5);
        const isHollow = away < 7 && (y < -34 || y > 34);
        if (away <= radius && !isHollow) {
          const strip = Math.round(Math.atan2(z - 10.5, x + 0.5) * 4);
          const tone = grain(strip, y >> 4, 3);
          const isInside = away < 9 && (y < -44 || y > 43);
          model.set(x, y, z, isInside ? BARK[2] : BARK[tone < 0.4 ? 0 : tone > 0.85 ? 2 : 1]);
        }
      }
    }
  }
  mossy(model, 8, 30);
  for (const [x, y] of [
    [-9, -20],
    [8, 14],
  ] as const) {
    model.box([x, y, 14], [x + 1, y + 1, 21], "#d9c7a0");
    blob(model, [x + 1, y + 1, 22], [5, 5, 2.6], "#b5543c");
  }
  return model;
}

const own = (
  id: string,
  name: string,
  footprint: Prop["footprint"],
  height: number,
  build: () => VoxelModel,
): Prop => ({
  id: `bois-aux-chenes-${id}`,
  name,
  family: "Forêt",
  note: "",
  footprint,
  height,
  build,
});
const OAKS = [1, 2, 3].map((variant) => ({
  prop: own(`chene-${variant}`, "Vieux chêne", [1, 1], 5, () => oak(20 + variant * 10)),
}));
const ELDER_OAK = { prop: own("ancetre", "Chêne ancêtre", [3, 3], 8, elder) };
const SHRINE = { prop: own("sanctuaire", "Sanctuaire", [2, 2], 2, shrine) };
const FALLEN = { prop: own("chene-couche", "Chêne couché", [1, 4], 1, fallen) };
const HERBS = { prop: kit("herbes"), isTallGrass: true } as const;
const FERN = { prop: kit("fougere") };
const BUSH = { prop: kit("buisson") };
const SAPLING = { prop: own("jeune", "Jeune chêne", [1, 1], 3, () => youngOak(70)) };
const GLOW = { prop: kit("champignons-lueur") };

/** The wood is a long bend: where its middle is, column by column. */
const middleAt = (x: number): number => 7 + 2.6 * Math.sin((x - 2) * 0.36);
/** Wider in front of the shrine. */
const reachAt = (x: number): number => 4.2 + 1.3 * Math.exp(-(((x - 13.5) / 3) ** 2));
const isInWood = (x: number, y: number): boolean =>
  x >= 0 && x < WIDTH && Math.abs(y - middleAt(x)) <= reachAt(x);

/** Mossy mounds, one half block higher at each step towards their middle. */
const MOUNDS = [
  [4, 5, 2],
  [10, 9, 2],
  [16, 4, 2],
  [23, 11, 2],
] as const;
const PONDS = [
  [5.5, 11, 2.1],
  [21.5, 5, 2.2],
] as const;
/** A walk goes from end to end, and one arm of it to the shrine. */
const isWalk = (x: number, y: number): boolean =>
  Math.abs(y - middleAt(x)) < 0.75 || ((x === 13 || x === 14) && y < middleAt(x));
const isPond = (x: number, y: number): boolean =>
  !isWalk(x, y) && PONDS.some(([px, py, size]) => Math.hypot(x - px, (y - py) * 1.2) < size);

const isUnderFallen = (x: number, y: number): boolean =>
  (x === 8 && y >= 10 && y <= 13) || (x === 18 && y >= 3 && y <= 6);

function groundAt(x: number, y: number): string {
  return isInWood(x, y) ? (isPond(x, y) ? "w" : isWalk(x, y) ? "P" : "g") : " ";
}

function heightAt(x: number, y: number): number {
  if (isWalk(x, y) || isPond(x, y) || isUnderFallen(x, y)) {
    return 2;
  }
  const mounds = MOUNDS.map(([mx, my, top]) =>
    Math.min(top, Math.max(0, Math.round(3.1 - Math.hypot(x - mx, y - my)))),
  );
  return 2 + Math.max(...mounds);
}

/** Objects that matter, by hand; `F` starts from the lowest of its four cells. */
const CHOSEN = new Map([
  ["8,13", "F"],
  ["18,6", "F"],
  ["12,1", "l"],
  ["15,1", "l"],
  ["4,5", "s"],
  ["23,11", "s"],
  ["10,10", "m"],
  ["16,4", "m"],
  ["26,9", "f"],
  ["5,11", "n"],
  ["21,5", "n"],
  ["2,3", "b"],
  ["12,8", "b"],
  ["20,9", "b"],
  ["25,4", "t"],
  ["1,9", "t"],
]);

function objectAt(x: number, y: number): string {
  const chosen = CHOSEN.get(`${x},${y}`);
  if (chosen !== undefined) {
    return chosen;
  }
  const isOpen = groundAt(x, y) !== "g" || isUnderFallen(x, y) || (Math.abs(x - 13.5) < 3 && y < 4);
  return !isOpen && Math.sin(x * 0.9 + 1) + Math.sin(y * 1.1 + x * 0.35) > 0.25 ? "h" : ".";
}

/** Under the trees, darker and higher as it goes away. */
function wood(x: number, y: number, distance: number): Ground | null {
  if (distance > 5.4 + grain(x >> 1, y >> 1, 4) * 2) {
    return null;
  }
  const ground = { block: "grass", halves: 2 + Math.min(3, Math.floor(distance / 1.7)) };
  // The shrine and the elder keep their clearing.
  if (Math.abs(x - 13.5) < 4.2 && y < 1) {
    const isApproach = Math.abs(x - 13.5) < 1.2 && y > -4;
    return { block: isApproach ? "packed-dirt" : "grass", halves: 2 };
  }
  if (distance >= 2 && isScattered(x, y, 2, 8)) {
    const variant = OAKS[Math.floor(grain(x, y, 2) * OAKS.length)];
    return { ...ground, ...(variant === undefined ? {} : { object: variant }) };
  }
  if (isScattered(x, y, 1, 5)) {
    return { ...ground, object: distance < 2 ? BUSH : SAPLING };
  }
  return isScattered(x, y, 2, 13) ? { ...ground, object: FERN } : ground;
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );
const camp = (x: number, y: number): Cells => rectangle(x, y, 2, 3);

export const sheet: MapSheet = {
  id: "bois-aux-chenes",
  isShipped: true,
  name: "Bois aux Chênes",
  region: "Johto",
  place: "La forêt sombre entre Écorcia et Doublonville.",
  intent:
    "Un long bois en lacet, où le sentier passe devant un sanctuaire veillé par le plus vieux des chênes. Deux arbres couchés le resserrent : on force le passage, ou on contourne par les herbes, les buttes et les mares. Un des arbres ment.",
  cast: [
    ["celebi", 14, 2, 1, "west"],
    ["noctowl", 17, 4, 1, "west"],
    ["oddish", 21, 8, 1, "west"],
    ["pikachu", 5, 8, 0, "east"],
    ["quagsire", 6, 10, 0, "east"],
    ["ledyba", 11, 6, 1, "west"],
  ],
  draw: () => ({
    margin: 9,
    around: wood,
    scenery: [
      { ...ELDER_OAK, x: 12, y: -4 },
      { ...SHRINE, x: 13, y: -1 },
      { ...GLOW, x: 11, y: -1 },
      { ...GLOW, x: 16, y: -1 },
    ],
    heights: drawn((x, y) => String(heightAt(x, y))),
    grounds: drawn(groundAt),
    objects: drawn(objectAt),
    legend: {
      F: FALLEN,
      h: HERBS,
      b: BUSH,
      l: GLOW,
      s: { prop: kit("souche") },
      m: { prop: kit("rocher-mousse") },
      n: { prop: kit("nenuphars") },
      f: { prop: kit("faux-arbre") },
      t: { prop: kit("arbre-petit") },
    },
    spawns: { 2: [camp(3, 7), camp(23, 7)] },
  }),
};
