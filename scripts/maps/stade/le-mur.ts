import { VoxelModel } from "../../voxel-model.js";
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

const GLACIER: Ramp = ["#4c7fb4", "#7fb4da", "#b9dcee"];

const WIDTH = 18;
const HEIGHT = 18;
/** In half blocks: the snow at the foot of the wall, and its top, four blocks above. */
const FOOT = 6;
const TOP = 14;
/** The wall crosses the whole map, over four rows: one has to climb it. */
const [WALL_FRONT, WALL_BACK] = [7, 10];
/** The stairs run along both ends of the map: nothing breaks a fall from the middle of the wall. */
const STAIR_WIDTH = 2;
const STAIR_FOOT = 3;

/** Shards of a glacier, broken along flat planes; snow holds on the ledges. */
function shards(height: number, seed: number): VoxelModel {
  const model = new VoxelModel();
  const cut = { sides: 5, slope: 0.13, top: 0.9 };
  boulder(model, [0, 0], [16, 13, height], GLACIER, { ...cut, seed });
  boulder(model, [12, 6], [9, 10, height * 0.68], GLACIER, { ...cut, seed: seed + 2 });
  boulder(model, [-13, -5], [9, 8, height * 0.5], GLACIER, { ...cut, seed: seed + 4 });
  boulder(model, [3, -13], [8, 7, height * 0.3], GLACIER, { ...cut, seed: seed + 6 });
  return model;
}

const own = (
  id: string,
  name: string,
  side: number,
  height: number,
  build: () => VoxelModel,
): Prop => ({
  id: `le-mur-${id}`,
  name,
  family: "Roches",
  note: "",
  footprint: [side, side],
  height,
  build,
});
const SHARDS = [
  own("seracs-1", "Séracs", 1, 6, () => shards(150, 5)),
  own("seracs-2", "Séracs", 1, 4.5, () => shards(112, 17)),
  own("seracs-3", "Séracs", 1, 3, () => shards(74, 31)),
] as const;
/** The only cells of the wall that hold a Pokemon back, counted from the side of each team. */
const SNOW_PATCHES = new Set([5, 9]);
const FIR = { prop: kit("sapin-neige") };
const STONE = { prop: kit("rocher-neige") };

/** Read from the side of the first team: the other half is the same turned by half a turn. */
function fromFront(x: number, y: number): readonly [number, number] {
  return y < HEIGHT / 2 ? [x, y] : [WIDTH - 1 - x, HEIGHT - 1 - y];
}

const isWall = (y: number): boolean => y >= WALL_FRONT && y <= WALL_BACK;

/** The wall climbs from both ends, where the stairs arrive, up to a lethal height over its middle. */
function heightAt(x: number, y: number): number {
  const [u, v] = fromFront(x, y);
  const end = Math.min(u, WIDTH - 1 - u);
  if (isWall(y)) {
    const slope = end < STAIR_WIDTH ? (v === WALL_FRONT ? 3 : 2) : end === 2 ? 2 : end < 5 ? 1 : 0;
    return TOP - slope;
  }
  return end < STAIR_WIDTH && v >= STAIR_FOOT ? FOOT + 1 + v - STAIR_FOOT : FOOT;
}

function groundAt(x: number, y: number): string {
  const [u, v] = fromFront(x, y);
  if ((u + v < 3 || u - v > WIDTH - 4) && v < 3) {
    return " ";
  }
  if (isWall(y)) {
    return v === WALL_FRONT + 1 && SNOW_PATCHES.has(u) ? "s" : "i";
  }
  if (heightAt(x, y) > FOOT) {
    // Snow holds on the outer half of the steps; the half above the drop is ice.
    return u === 0 || u === WIDTH - 1 ? "s" : "i";
  }
  const drift = Math.sin(u * 0.9 + v * 0.5) + Math.sin(u * 0.35 - v * 1.3 + 1);
  return v >= 5 || drift > 0.75 ? "i" : drift < -0.6 ? "r" : "s";
}

/** A shelf of the glacier, broken off all around above the void. */
function glacier(x: number, y: number, distance: number): Ground | null {
  if (distance > 5 + grain(x >> 1, y >> 1, 4) * 2.4) {
    return null;
  }
  const halves = Math.max(1, FOOT - Math.round(distance * 1.1 - 0.6));
  const ground = {
    block: Math.sin(x * 0.8 + y * 0.3) + Math.sin(y * 0.9 - x * 0.2) > -0.3 ? "ice" : "snow",
    halves,
  };
  // The wall goes on past the map, then breaks down.
  if (isWall(y) && distance < 4) {
    return { block: "ice", halves: distance < 3 ? TOP - 3 : TOP - 5 };
  }
  const isAlong = y >= WALL_FRONT - 1 && y <= WALL_BACK + 1;
  if (distance >= 2 && isScattered(x, y, isAlong ? 1 : 2, 6)) {
    const size = isAlong ? 0 : Math.floor(grain(x, y, 2) * 3);
    return { ...ground, object: { prop: SHARDS[size] ?? SHARDS[0] } };
  }
  return distance >= 1.5 && isScattered(x, y, 1, 19) ? { ...ground, object: FIR } : ground;
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];

const MARKS: Readonly<Record<string, string>> = {
  "4,4": "s",
  "13,4": "s",
  "8,2": "s",
};

export const sheet: MapSheet = {
  id: "le-mur",
  isShipped: true,
  name: "Le Mur",
  place: "Stade de Combat",
  intent:
    "Un rempart de glace haut de quatre cubes, d'un bord à l'autre : pour passer, il faut monter par les marches, tout au bout. En haut, rien où s'abriter et presque rien qui retienne : une poussée, on glisse jusqu'au bord, et la chute est mortelle.",
  replaces: "le-mur",
  cast: [
    ["lapras", 7, 8, 1, "south"],
    ["jynx", 1, 5, 1, "south"],
    ["dewgong", 11, 2, 1, "south"],
    ["pikachu", 11, 9, 0, "north"],
    ["charizard", 8, 15, 0, "north"],
    ["snorlax", 16, 12, 0, "north"],
  ],
  draw: () => ({
    margin: 7,
    around: glacier,
    heights: drawn((x, y) => heightAt(x, y).toString(36)),
    grounds: drawn(groundAt),
    objects: drawn((x, y) => MARKS[fromFront(x, y).join()] ?? "."),
    legend: { s: STONE },
    spawns: {
      2: facing(rectangle(6, 0, 6, 2)),
      3: [rectangle(8, 0, 2, 2), rectangle(2, 8, 2, 2), rectangle(14, 8, 2, 2)],
      4: [...facing(rectangle(3, 0, 3, 1)), ...facing(rectangle(12, 0, 3, 1))],
      6: [
        ...facing(rectangle(4, 5, 2, 1)),
        ...facing(rectangle(14, 8, 2, 1)),
        ...facing(rectangle(11, 1, 2, 1)),
      ],
      12: [
        [6, 0],
        [0, 8],
        [15, 2],
        [11, 6],
        [3, 4],
        [12, 7],
      ].flatMap(([x = 0, y = 0]) => facing([{ x, y }])),
    },
  }),
};
