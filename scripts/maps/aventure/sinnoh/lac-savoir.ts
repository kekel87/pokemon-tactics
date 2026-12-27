import { VoxelModel } from "../../../voxel-model.js";
import { blob, boulder, grain, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { type Ground, isScattered, kit, type MapSheet, rectangle } from "../../map-kit.js";

const CLIFF: Ramp = ["#3d4660", "#59657f", "#7f8ca3"];
const SNOW: Ramp = ["#8fa9c4", "#b4cadb", "#d3e1e8"];
const ICE: Ramp = ["#4c7fb4", "#86bbde", "#bfe0ee"];
/** What the guardian of knowledge lights its cave with. */
const GOLD: Ramp = ["#c98a2e", "#efc04f", "#f8e39a"];

const WIDTH = 22;
const HEIGHT = 21;
const MIDDLE = (WIDTH - 1) / 2;

/** Snow on every plane that looks up, and on all of them above a ragged line. */
function snowed(model: VoxelModel, from: number, seed: number): void {
  model.paint((x, y, z) => {
    const tone = CLIFF.indexOf(model.colorAt(x, y, z) ?? ICE[0]);
    const line = from + (grain((x + y) >> 4, (x - y) >> 4, seed) - 0.5) * from * 0.5;
    if (tone === -1 || (tone < 2 && z < line)) {
      return null;
    }
    return SNOW[z < line * 0.3 ? 0 : tone === 2 ? 2 : tone === 1 ? 1 : 0];
  });
}

/** The cavern of the islet: a hill of rock under the snow, and a mouth with gold light inside. */
function cavern(): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [2, 6], [44, 38, 104], CLIFF, { seed: 61, sides: 7, slope: 0.42, top: 0.9 });
  boulder(model, [-36, 6], [24, 32, 62], CLIFF, { seed: 34, sides: 6, slope: 0.35, top: 0.9 });
  boulder(model, [38, 10], [22, 30, 50], CLIFF, { seed: 47, sides: 6, slope: 0.35, top: 0.9 });
  snowed(model, 74, 3);
  // The mouth goes in from the front until it meets the light.
  for (let x = -20; x <= 19; x++) {
    for (let z = 0; z <= 45; z++) {
      const far = Math.hypot((x + 0.5) / 18, z / 42);
      if (far > 1.06) {
        continue;
      }
      for (let y = -48; y <= -24; y++) {
        model.remove(x, y, z);
      }
      if (far > 0.9) {
        model.box([x, -34, z], [x, -25, z], CLIFF[z % 8 < 4 ? 0 : 1]);
      }
      const glow = Math.hypot((x + 0.5) / 13, (z - 8) / 28);
      model.set(
        x,
        -24,
        z,
        glow < 0.4 ? GOLD[2] : glow < 0.8 ? GOLD[1] : glow < 1.1 ? GOLD[0] : "#2a2c40",
      );
      if (z === 0 && far < 0.9) {
        model.box([x, -34, 0], [x, -25, 0], Math.abs(x + 0.5) < 8 ? GOLD[0] : CLIFF[0]);
      }
    }
  }
  for (let x = -16; x <= 14; x += 5) {
    const length = 5 + Math.round(grain(x, 2, 3) * 8);
    const top = Math.round(42 * Math.sqrt(1 - ((x + 1) / 18) ** 2));
    model.box([x, -35, top - length], [x + 1, -34, top + 1], ICE[2]);
    model.box([x - 1, -35, top - 2], [x + 2, -34, top + 1], ICE[1]);
  }
  return model;
}

function peak(seed: number, top: number): VoxelModel {
  const model = new VoxelModel();
  const side = seed % 2 === 0 ? 1 : -1;
  const cut = { sides: 7, slope: 0.5, top: 1 };
  boulder(model, [0, 4], [44, 40, top], CLIFF, { ...cut, seed });
  boulder(model, [side * 28, -14], [24, 28, top * 0.58], CLIFF, { ...cut, seed: seed + 3 });
  boulder(model, [side * -30, -12], [20, 24, top * 0.36], CLIFF, { ...cut, seed: seed + 5 });
  snowed(model, top * 0.55, seed);
  return model;
}

/** Snow the wind heaped up, long and low, on the banks. */
function drift(half: number, seed: number): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, share, high] of [
    [0, 0, 1, 4],
    [-half * 0.35, -half * 0.3, 0.6, 8],
    [half * 0.4, half * 0.3, 0.55, 5],
  ] as const) {
    blob(model, [x, y, 0], [half * share, half * share * 0.8, high], SNOW[2]);
  }
  model.paint((x, y, z) => {
    const ridge = z + Math.sin((x + seed * 5) * 0.16) * 1.4 + y * 0.08;
    return ridge > 4.5 ? "#e6eff3" : ridge > 1.8 ? SNOW[2] : SNOW[1];
  });
  return model;
}

/** Slabs the wind pushed up on the shore. */
function slabs(): VoxelModel {
  const model = new VoxelModel();
  const cut = { sides: 5, slope: 0.25, top: 1 };
  boulder(model, [-3, 2], [8, 6, 25], ICE, { ...cut, seed: 11 });
  boulder(model, [6, -4], [6, 5, 16], ICE, { ...cut, seed: 17 });
  boulder(model, [-7, -7], [5, 4, 10], ICE, { ...cut, seed: 23 });
  return model;
}

const own = (
  id: string,
  name: string,
  footprint: Prop["footprint"],
  height: number,
  build: () => VoxelModel,
): Prop => ({ id: `lac-savoir-${id}`, name, family: "Glace", note: "", footprint, height, build });
const CAVERN = { prop: own("caverne", "Caverne Savoir", [5, 4], 4, cavern) };
const PEAKS = [
  { prop: own("pic-1", "Pic enneigé", [4, 4], 7, () => peak(6, 168)) },
  { prop: own("pic-2", "Pic enneigé", [4, 4], 5, () => peak(15, 122)) },
] as const;
const SLABS = { prop: own("plaques", "Plaques de glace", [1, 1], 1, slabs) };
const DRIFTS = [
  { prop: own("congere-1", "Congère", [2, 2], 0.5, () => drift(23, 1)) },
  { prop: own("congere-2", "Petite congère", [1, 1], 0.5, () => drift(12, 4)) },
] as const;
const FIR = { prop: kit("sapin-neige") };
const STONE = { prop: kit("rocher-neige") };

const isLake = (x: number, y: number): boolean =>
  Math.hypot((x - MIDDLE) / 10.6, (y - 5.5) / 10) < 1;
const islandAt = (x: number, y: number): number => Math.hypot((x - MIDDLE) / 5.6, (y - 3.6) / 4.6);
/** Two arms of ice, left and right, from the shore to the islet. */
const isArm = (x: number, y: number): boolean => {
  const side = Math.abs(x - MIDDLE);
  return y >= 5 && Math.abs(side - (4.2 + (y - 6) * 0.22 + Math.sin(y * 1.1) * 0.9)) < 1;
};
/** In the middle, floes with slush between them: straight, slow, under every eye. */
const isFloe = (x: number, y: number): boolean => Math.abs(x - MIDDLE) < 1 && y > 7;
/** The lake is only played where one can fall in: elsewhere it is scenery. */
const isPlayed = (x: number, y: number): boolean =>
  y >= 2 &&
  Math.hypot((x - MIDDLE) / 11, (y - 9.5) / 11.4) < 1 &&
  (!isLake(x, y) || (Math.abs(x - MIDDLE) < 8 && (y > 4 || islandAt(x, y) < 1)));

function groundAt(x: number, y: number): string {
  if (!isPlayed(x, y)) {
    return " ";
  }
  if (islandAt(x, y) < 1) {
    return islandAt(x, y) > 0.8 || Math.abs(x - MIDDLE) > 1 ? "S" : "r";
  }
  if (isLake(x, y)) {
    return isArm(x, y) ? "i" : isFloe(x, y) ? (y % 3 === 0 ? "w" : "i") : "W";
  }
  return Math.sin(x * 0.8 + y * 0.5) + Math.sin(y * 1.2 - x * 0.3) > 0.9 ? "r" : "S";
}

function heightAt(x: number, y: number): number {
  const island = islandAt(x, y);
  if (island < 1) {
    return island < 0.72 ? 4 : 3;
  }
  return isLake(x, y) ? 2 : y > 17.4 + Math.sin(x * 0.7) ? 4 : 3;
}

const CHOSEN = new Map([
  ["7,4", "p"],
  ["13,3", "p"],
  ["9,6", "o"],
  ["3,14", "o"],
  ["18,14", "p"],
  ["7,16", "o"],
  ["14,17", "o"],
  ["12,16", "p"],
  ["5,18", "p"],
  ["17,17", "n"],
  ["3,16", "n"],
]);

const farFromLake = (x: number, y: number): number => Math.hypot(x - MIDDLE, (y - 6.5) * 1.02);
/** Past the ragged end of the scenery. */
const isBeyond = (x: number, y: number): boolean =>
  farFromLake(x, y) > 16.6 + grain(x >> 1, y >> 1, 5) * 1.6;
/** The banks rise away from the lake, in half blocks. */
const bankAt = (x: number, y: number): number =>
  3 + Math.min(2, Math.floor((farFromLake(x, y) - 10) / 2.2));

/** The lake closes behind the islet, then the banks, the firs and the peaks of the north. */
function shore(x: number, y: number, distance: number): Ground | null {
  if (isBeyond(x, y)) {
    return null;
  }
  if (islandAt(x, y) < 1.12) {
    return { block: "packed-snow", halves: 4 };
  }
  if (isLake(x, y) || Math.hypot(x - MIDDLE, y - 4.5) < 11) {
    const isShelf = !isLake(x, y) || grain(x >> 1, y >> 1, 12) < 0.16;
    return isShelf ? { block: "ice", halves: 2 } : { block: "deep-water", halves: 2 };
  }
  const halves = bankAt(x, y);
  const ground = { block: grain(x >> 1, y >> 1, 8) < 0.12 ? "ice" : "packed-snow", halves };
  const isPeak = y < -3 && Math.abs(x - MIDDLE) < 14;
  if (isPeak || distance <= 1.5) {
    return ground;
  }
  if (isScattered(x, y, 1, 27)) {
    return { ...ground, object: FIR };
  }
  // A wide drift also lies on the cells to the right and behind: all of them, at one height.
  const isWide = [1, 2, 3].every((cell) => {
    const [right, back] = [x + (cell & 1), y - (cell >> 1)];
    return !isBeyond(right, back) && bankAt(right, back) === halves;
  });
  return grain(x, y, 31) < 0.42 ? { ...ground, object: DRIFTS[isWide ? 0 : 1] } : ground;
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );

export const sheet: MapSheet = {
  id: "lac-savoir",
  name: "Lac Savoir",
  region: "Sinnoh",
  place: "Le lac au nord de Frimapic, là où dort Créhelf.",
  intent:
    "Un lac noir au pied des pics, et sur son îlot une caverne d'où sort une lumière. On y va par deux bras de glace, où une poussée finit à l'eau, ou tout droit par les plaques qui flottent, plus lentes et à découvert.",
  cast: [
    ["uxie", 10, 3, 1, "south"],
    ["glaceon", 7, 5, 1, "south"],
    ["snover", 13, 5, 1, "south"],
    ["mamoswine", 9, 18, 0, "north"],
    ["piplup", 11, 13, 0, "north"],
    ["sneasel", 16, 13, 0, "north"],
  ],
  draw: () => ({
    margin: 12,
    around: shore,
    scenery: [
      { ...CAVERN, x: 8, y: 1 },
      { ...PEAKS[0], x: 3, y: -6 },
      { ...PEAKS[1], x: 13, y: -6 },
    ],
    heights: drawn((x, y) => String(heightAt(x, y))),
    grounds: drawn(groundAt),
    objects: drawn((x, y) => CHOSEN.get(`${x},${y}`) ?? "."),
    legend: { p: SLABS, o: STONE, n: FIR },
    spawns: { 2: [rectangle(8, 18, 6, 1), rectangle(8, 4, 6, 1)] },
  }),
};
