import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { blob, boulder, grain, type Prop, type Ramp } from "../../voxel-props/kit.js";
import {
  across,
  type Cells,
  type Ground,
  isScattered,
  kit,
  type MapSheet,
  rectangle,
} from "../map-kit.js";

const BASALT: Ramp = ["#33272f", "#513e44", "#7d6058"];
const GLOW = "#ff8a1f";
const HOT = "#ffd23f";
const EMBER = "#d8431c";

const SIZE = 20;
const CENTRE = (SIZE - 1) / 2;
/** Radius of each terrace, from the lake to the edge, and its height in half blocks. */
const TERRACES = [
  [1, 3],
  [3.4, 2],
  [5.2, 3],
  [7, 4],
  [8.8, 5],
  [10.3, 6],
] as const;
/** Lava only comes one block high: it is the bottom of everything. */
const LAVA = 2;
const LAKE = 3.4;
const SHORE = 5.2;
const EDGE = 10.3;

/** Runs down a wall of rock in broken lines, brighter at the bottom. */
function crackColor(
  x: number,
  y: number,
  z: number,
  height: number,
  seed: number,
): VoxelColor | null {
  const turn =
    Math.atan2(y, x) * 2.2 + Math.sin(z * 0.13 + seed) * 0.5 + (z > height / 3 ? 0.3 : 0);
  const isCrack = Math.abs(Math.sin(turn)) < 0.1 - (z / height) * 0.08;
  return isCrack ? (z < height * 0.25 ? HOT : z < height * 0.5 ? GLOW : EMBER) : null;
}

function crack(model: VoxelModel, height: number, seed: number): VoxelModel {
  model.paint((x, y, z) => (z < height * 0.72 ? crackColor(x, y, z, height, seed) : null));
  return model;
}

/** Shards of basalt leaning on each other, still burning inside. */
function crag(height: number, seed: number): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 0], [15, 14, height], BASALT, { seed, sides: 6, slope: 0.2, top: 0.6 });
  boulder(model, [11, -8], [10, 9, height * 0.62], BASALT, {
    seed: seed + 3,
    sides: 5,
    slope: 0.2,
  });
  boulder(model, [-12, 7], [8, 9, height * 0.4], BASALT, { seed: seed + 5, sides: 5, slope: 0.25 });
  return crack(model, height, seed);
}

/** The heart of the crater: a cone that spits, streams of lava down its sides. */
function vent(): VoxelModel {
  const model = new VoxelModel();
  const height = 34;
  for (let z = 0; z < height; z++) {
    const radius = 23 - z * 0.42 + Math.sin(z * 0.8) * 0.5;
    for (let x = -24; x < 24; x++) {
      for (let y = -24; y < 24; y++) {
        const [u, v] = [x + 0.5, y + 0.5];
        const angle = Math.atan2(v, u);
        const far = Math.hypot(u, v) + Math.sin(angle * 5 + 1) * 1.3;
        if (far > radius || (z > height - 6 && far < 5)) {
          continue;
        }
        const stream = Math.abs(Math.sin(angle * 2 + Math.sin(z * 0.2) * 0.35));
        const isStream = stream < 0.28 - z * 0.002;
        const tone = z % 9 < 2 ? BASALT[2] : Math.sin(angle * 3) > 0 ? BASALT[1] : BASALT[0];
        const isPool = far < 8 && z > height - 8;
        model.set(x, y, z, isPool ? HOT : isStream ? (stream < 0.12 ? HOT : GLOW) : tone);
      }
    }
  }
  const drops = [
    [0, 0, 36, 6],
    [2, -1, 43, 4.5],
    [-2, 2, 49, 3],
    [8, 4, 45, 2.4],
    [-9, -3, 42, 2.2],
    [5, -9, 47, 1.9],
    [-6, 9, 40, 1.8],
  ] as const;
  for (const [x, y, z, radius] of drops) {
    blob(model, [x, y, z], [radius, radius, radius], GLOW);
    blob(model, [x, y, z + radius * 0.3], [radius * 0.8, radius * 0.8, radius * 0.8], HOT);
  }
  return model;
}

const own = (
  id: string,
  name: string,
  side: number,
  height: number,
  build: () => VoxelModel,
): Prop => ({
  id: `volcan-actif-${id}`,
  name,
  family: "Roches",
  note: "",
  footprint: [side, side],
  height,
  build,
});
const VENT = own("bouche", "Bouche du volcan", 2, 2, vent);
const CRAGS = [
  own("aiguille-1", "Aiguille de basalte", 1, 6, () => crag(142, 12)),
  own("aiguille-2", "Aiguille de basalte", 1, 4, () => crag(98, 25)),
  own("aiguille-3", "Aiguille de basalte", 1, 3, () => crag(66, 41)),
] as const;
const LAVA_ROCK = { prop: kit("rocher-lave") };

const radiusAt = (x: number, y: number): number => Math.hypot(x - CENTRE, y - CENTRE);
/** Cells across the two rifts that split the crater, east and west. */
const besideStream = (y: number): number => Math.abs(y - CENTRE);
const isBridge = (x: number): boolean => {
  const along = Math.abs(x - CENTRE);
  return along > 6 && along < 8;
};
/** The same on both sides of the crater, so that no team has more fire than the other. */
const patch = (x: number, y: number): number => {
  const isSecondHalf = y > CENTRE;
  const [u, v] = isSecondHalf ? [SIZE - 1 - x, SIZE - 1 - y] : [x, y];
  return grain(u >> 1, v >> 1, 23);
};

function groundAt(x: number, y: number): string {
  const radius = radiusAt(x, y);
  if (radius > EDGE) {
    return " ";
  }
  if (radius < 1) {
    return "N";
  }
  if (radius < LAKE) {
    return "L";
  }
  if (radius < SHORE || isBridge(x)) {
    return "N";
  }
  if (besideStream(y) < 1) {
    return "L";
  }
  const isBank = besideStream(y) < 2;
  const isPath = Math.abs(x - CENTRE) < 1;
  return isBank || (!isPath && radius > 5.8 && radius < 9.2 && patch(x, y) < 0.42) ? "m" : "N";
}

const heightAt = (x: number, y: number): number =>
  groundAt(x, y) === "L"
    ? LAVA
    : (TERRACES.find(([radius]) => radiusAt(x, y) < radius)?.[1] ?? LAVA);

/** The crest of the crater, then the outer side of the mountain. The two rifts split both. */
function crest(x: number, y: number, distance: number): Ground | null {
  if (distance > 7 + grain(x, y, 4) * 1.2) {
    return null;
  }
  // The mountain stands in the lava it has poured.
  if (besideStream(y) < 1 || distance > 6.1) {
    return { block: "lava", halves: LAVA };
  }
  const halves = distance < 3 ? 6 + Math.round(distance * 0.7) : Math.round(12 - distance * 1.4);
  const isBurning = besideStream(y) < 2 || grain(x >> 1, y >> 1, 9) < 0.62;
  const ground = { block: isBurning ? "magma" : "volcanic-rock", halves };
  if (distance >= 1.8 && besideStream(y) > 2 && isScattered(x, y, 2, 6)) {
    return { ...ground, object: { prop: CRAGS[Math.floor(grain(x, y, 2) * 3)] ?? CRAGS[0] } };
  }
  return isScattered(x, y, 2, 8) && distance > 1 ? { ...ground, object: LAVA_ROCK } : ground;
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (__, x) => pick(x, y)).join(""),
  );
const facing = (cells: Cells): Cells[] => [cells, across(cells, SIZE, SIZE)];
const ROCKS: Cells = [
  ...rectangle(6, 4, 1, 1),
  ...rectangle(13, 5, 1, 1),
  ...rectangle(3, 6, 1, 1),
  ...rectangle(16, 7, 1, 1),
  ...rectangle(10, 2, 1, 1),
];
const OBSTACLES = new Set(facing(ROCKS).flatMap((cells) => cells.map(({ x, y }) => `${x},${y}`)));

export const sheet: MapSheet = {
  id: "volcan-actif",
  name: "Volcan Actif",
  place: "Stade de Combat",
  intent:
    "Le fond d'un cratère : un lac de lave, une berge étroite autour, et deux failles qui coupent le terrain en deux. On passe par la berge, au ras du lac, ou par un des deux ponts, que l'autre camp surveille d'en haut.",
  replaces: "volcano",
  cast: [
    ["charizard", 9, 4, 1, "south"],
    ["magmar", 14, 5, 1, "south"],
    ["golem", 7, 2, 1, "south"],
    ["pikachu", 10, 16, 0, "north"],
    ["snorlax", 13, 14, 0, "west"],
    ["arcanine", 3, 12, 0, "north"],
  ],
  draw: () => ({
    margin: 9,
    around: crest,
    heights: drawn((x, y) => heightAt(x, y).toString(36)),
    grounds: drawn(groundAt),
    // The vent starts from its lower left cell.
    objects: drawn((x, y) => (x === 9 && y === 10 ? "V" : OBSTACLES.has(`${x},${y}`) ? "o" : ".")),
    legend: { V: { prop: VENT }, o: LAVA_ROCK },
    spawns: {
      2: facing(rectangle(7, 0, 6, 2)),
      3: [rectangle(8, 0, 4, 1), rectangle(1, 13, 2, 2), rectangle(17, 13, 2, 2)],
      4: [...facing(rectangle(4, 2, 3, 1)), ...facing(rectangle(13, 2, 3, 1))],
      6: [
        ...facing(rectangle(9, 0, 2, 1)),
        ...facing(rectangle(2, 4, 2, 1)),
        ...facing(rectangle(16, 4, 2, 1)),
      ],
      12: [
        [9, 1],
        [4, 4],
        [14, 2],
        [2, 7],
        [18, 6],
        [8, 5],
      ].flatMap(([x = 0, y = 0]) => facing([{ x, y }])),
    },
  }),
};
