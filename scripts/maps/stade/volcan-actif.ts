import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { boulder, grain, type Prop, type Ramp } from "../../voxel-props/kit.js";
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
/** Cells of lava around the ground. */
const MOAT = 3;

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

/** A moat of lava, so that the ground one plays on ends with a cliff, then the walls of the crater. */
function crest(x: number, y: number, distance: number): Ground | null {
  if (distance > 8 + grain(x, y, 4)) {
    return null;
  }
  // The two rifts pour into the moat, and out on the other side of the walls.
  if (distance < MOAT || besideStream(y) < 1 || distance > 7.6) {
    return { block: "lava", halves: LAVA };
  }
  // The walls climb slowly: seen from any side, the near one must not hide the lava behind it.
  const climb = (Math.min(distance, 6.4) - MOAT + 1.2) * 1.15;
  const halves = LAVA + Math.round(climb - Math.max(0, distance - 6.4) * 3);
  const isBurning = besideStream(y) < 2 || grain(x >> 1, y >> 1, 9) < 0.62;
  const ground = { block: isBurning ? "magma" : "volcanic-rock", halves };
  if (distance >= 4.5 && besideStream(y) > 2 && isScattered(x, y, 2, 6)) {
    return { ...ground, object: { prop: CRAGS[Math.floor(grain(x, y, 2) * 3)] ?? CRAGS[0] } };
  }
  return isScattered(x, y, 2, 8) ? { ...ground, object: LAVA_ROCK } : ground;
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
  isShipped: true,
  name: "Volcan Actif",
  place: "Stade de Combat",
  intent:
    "La bouche d'un volcan : un anneau de roche qui flotte dans la lave, un lac brûlant au milieu et deux failles qui coupent le terrain en deux. On passe par la berge, au ras du lac, ou par un des deux ponts, que l'autre camp surveille d'en haut.",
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
    objects: drawn((x, y) => (OBSTACLES.has(`${x},${y}`) ? "o" : ".")),
    legend: { o: LAVA_ROCK },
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
