import { VoxelPart } from "../../../../packages/view-core/src/voxel-parts.js";
import { VoxelModel } from "../../../voxel-model.js";
import { partOf } from "../../../voxel-parts.js";
import { boulder, grain, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { type Ground, kit, type MapSheet, rectangle } from "../../map-kit.js";

const STONE: Ramp = ["#2b2e45", "#40445f", "#5d617d"];
const TEAL: Ramp = ["#1f7285", "#3fb0b4", "#a5e6d8"];
const AZURE: Ramp = ["#2f5aa6", "#5a92d2", "#b0d6ee"];
const ROSE: Ramp = ["#8a4a96", "#c07fc4", "#e9bfe0"];

const WIDTH = 30;
const HEIGHT = 13;

/**
 * A blade of crystal polished like glass: straight sides, a slanted top, and across its faces the
 * oblique bands of light one sees in a mirror.
 */
function blade(
  model: VoxelModel,
  [cx, cy]: readonly [number, number],
  [wide, deep, tall]: readonly [number, number, number],
  ramp: Ramp,
  { lean = 0, tilt = 0.5 } = {},
): void {
  for (let z = 0; z < tall; z++) {
    const shift = Math.round(lean * z);
    for (let u = -wide; u < wide; u++) {
      const roof = tall - (tilt > 0 ? u + wide : wide - u) * Math.abs(tilt);
      if (z > roof) {
        continue;
      }
      // Bevelled on both sides, like a cut stone.
      const reach = deep * Math.min(1, (wide - Math.abs(u + 0.5)) / (wide * 0.35) + 0.25);
      const band = (((u - z * 0.6) % 46) + 46) % 46;
      const isBevel = Math.abs(u + 0.5) > wide * 0.68;
      const isTop = z > roof - 2;
      const tone = isTop || band < 7 || (band > 11 && band < 14) ? 2 : isBevel ? 0 : 1;
      model.box(
        [cx + u + shift, Math.round(cy - reach), z],
        [cx + u + shift, Math.round(cy + reach) - 1, z],
        partOf(ramp[tone], VoxelPart.Shining),
      );
    }
  }
}

/** The great mirror: a wall of blades at the back of the hall, six cubes high. */
function greatMirror(): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 6], [66, 26, 20], STONE, { seed: 14, sides: 8 });
  blade(model, [-46, 8], [15, 9, 84], ROSE, { lean: -0.1, tilt: -0.8 });
  blade(model, [46, 8], [16, 9, 92], ROSE, { lean: 0.1, tilt: 0.8 });
  blade(model, [-25, 4], [17, 10, 122], AZURE, { lean: -0.04, tilt: -0.7 });
  blade(model, [26, 5], [16, 10, 112], AZURE, { lean: 0.05, tilt: 0.8 });
  blade(model, [0, -2], [25, 11, 150], TEAL, { tilt: 0.55 });
  blade(model, [-38, -12], [8, 6, 40], TEAL, { lean: -0.12, tilt: -0.7 });
  blade(model, [37, -12], [9, 6, 46], TEAL, { lean: 0.12, tilt: 0.7 });
  return model;
}

/** What stands in the way: a mirror a Pokemon high, and its splinters. */
function mirror(ramp: Ramp, other: Ramp, side: number): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 0], [11, 10, 6], STONE, { seed: 20 + side, sides: 6 });
  blade(model, [side, 1], [7, 4, 36], ramp, { lean: side * 0.05, tilt: side * 0.8 });
  blade(model, [side * -6, -4], [4, 3, 20], other, { lean: side * -0.15, tilt: side * -0.8 });
  blade(model, [side * 7, -5], [3, 3, 13], other, { lean: side * 0.15, tilt: side * 0.8 });
  return model;
}

/** The side of the gallery: broad broken rock, sometimes with blades grown through it. */
function pillar(seed: number, height: number, ramp: Ramp | null): VoxelModel {
  const model = new VoxelModel();
  const cut = { sides: 7, slope: 0.1, top: 0.35 };
  boulder(model, [0, 2], [31, 27, height], STONE, { ...cut, seed });
  boulder(model, [20, -8], [18, 18, height * 0.72], STONE, { ...cut, seed: seed + 2 });
  boulder(model, [-19, -7], [17, 18, height * 0.5], STONE, { ...cut, seed: seed + 4 });
  if (ramp !== null) {
    blade(model, [-4, -23], [8, 5, height * 0.66], ramp, { lean: -0.06, tilt: -0.8 });
    blade(model, [15, 25], [7, 5, height * 0.56], ramp, { lean: 0.08, tilt: 0.8 });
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
  id: `grotte-miroitante-${id}`,
  name,
  family: "Cristal",
  note: "",
  footprint,
  height,
  build,
});
const GREAT_MIRROR = { prop: own("grand-miroir", "Grand miroir", [6, 2], 6, greatMirror) };
const MIRRORS = [
  { prop: own("miroir-1", "Miroir de cristal", [1, 1], 1.5, () => mirror(TEAL, AZURE, 1)) },
  { prop: own("miroir-2", "Miroir de cristal", [1, 1], 1.5, () => mirror(AZURE, ROSE, -1)) },
  { prop: own("miroir-3", "Miroir de cristal", [1, 1], 1.5, () => mirror(ROSE, TEAL, 1)) },
] as const;
const PILLARS = [
  { prop: own("pilier-1", "Paroi", [1, 1], 5, () => pillar(12, 122, null)) },
  { prop: own("pilier-2", "Paroi", [1, 1], 4, () => pillar(27, 98, TEAL)) },
  { prop: own("pilier-3", "Paroi", [1, 1], 5, () => pillar(35, 112, null)) },
  { prop: own("pilier-4", "Paroi", [1, 1], 4, () => pillar(44, 90, ROSE)) },
] as const;
const RUBBLE = { prop: kit("stalagmites") };

/** The gallery winds; in the middle it opens on the hall of the great mirror. */
const middleAt = (x: number): number => 6.4 + 2.7 * Math.sin((x - 1) * 0.42);
const reachAt = (x: number): number => 2.9 + 1.9 * Math.exp(-(((x - 14.5) / 3.4) ** 2));
const isInside = (x: number, y: number): boolean => Math.abs(y - middleAt(x)) <= reachAt(x);
/** In front of the great mirror, the floor itself is one. */
const isPolished = (x: number, y: number): boolean =>
  Math.hypot((x - 14.5) / 3.6, (y - 4) / 2.6) < 1;
const isPool = (x: number, y: number): boolean =>
  Math.hypot(x - 7, (y - 10) * 1.2) < 1.9 || Math.hypot(x - 21.5, (y - 9) * 1.1) < 1.9;

const groundAt = (x: number, y: number): string =>
  isInside(x, y) ? (isPolished(x, y) ? "i" : isPool(x, y) ? "w" : "R") : " ";

/** Ledges, on one side then on the other. */
function heightAt(x: number, y: number): number {
  if (isPolished(x, y) || isPool(x, y)) {
    return 2;
  }
  const side = (y - middleAt(x)) * (Math.sin(x * 0.5 + 0.6) > 0 ? -1 : 1);
  return side > 1.9 ? 4 : side > 0.9 ? 3 : 2;
}

const CHOSEN = new Map([
  ["5,6", "1"],
  ["8,7", "2"],
  ["10,4", "3"],
  ["12,7", "1"],
  ["17,7", "2"],
  ["19,4", "3"],
  ["20,8", "1"],
  ["24,6", "2"],
  ["0,8", "s"],
  ["6,11", "c"],
  ["15,8", "s"],
  ["22,11", "c"],
  ["27,3", "s"],
  ["28,5", "3"],
]);

/** Rock all around, low against the gallery, then up to the vault. */
function rock(x: number, y: number, distance: number): Ground | null {
  const end = 3.1 + grain(x >> 1, y >> 1, 4);
  if (distance > end + 1.2) {
    return null;
  }
  const isHall = Math.abs(x - 14.5) < 3.6 && y < 1;
  const ground = { block: "cave-rock", halves: distance < 1.5 || isHall ? 3 : 4 };
  // The last cell stays bare: a rock on the very edge would hang over the void.
  if (isHall || distance < 1.9 || distance > end) {
    return ground;
  }
  // Close enough to each other to leave no gap.
  if ((x + y * 2) % 3 === 0) {
    return { ...ground, object: PILLARS[Math.floor(grain(x, y, 9) * 4)] ?? PILLARS[0] };
  }
  return ground;
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );

export const sheet: MapSheet = {
  id: "grotte-miroitante",
  isShipped: true,
  name: "Grotte Miroitante",
  region: "Kalos",
  place: "La grotte de cristal entre Yantreizh et la Route 11.",
  intent:
    "Un long boyau de pierre sombre où des miroirs de cristal barrent la vue. Au milieu, il s'ouvre sur le grand miroir : le sol y est si poli qu'on y glisse. Les corniches passent d'un côté à l'autre, il faut traverser pour garder la hauteur.",
  cast: [
    ["carbink", 14, 2, 1, "south"],
    ["sableye", 18, 5, 1, "west"],
    ["mawile", 11, 5, 0, "east"],
    ["solrock", 6, 8, 0, "east"],
    ["wobbuffet", 4, 9, 0, "east"],
    ["roggenrola", 23, 9, 1, "west"],
  ],
  draw: () => ({
    margin: 6,
    around: rock,
    scenery: [{ ...GREAT_MIRROR, x: 12, y: -2 }],
    heights: drawn((x, y) => String(heightAt(x, y))),
    grounds: drawn(groundAt),
    objects: drawn((x, y) => CHOSEN.get(`${x},${y}`) ?? "."),
    legend: {
      "1": MIRRORS[0],
      "2": MIRRORS[1],
      "3": MIRRORS[2],
      s: RUBBLE,
      c: { prop: kit("champignons-lueur") },
    },
    spawns: { 2: [rectangle(3, 7, 2, 3), rectangle(22, 6, 2, 3)] },
  }),
};
