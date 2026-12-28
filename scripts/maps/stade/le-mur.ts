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
const FROST = "#d5e9f0";

const WIDTH = 22;
const HEIGHT = 18;
/** In half blocks: the snow at the foot of the wall, and its top, four blocks above. */
const FOOT = 6;
const TOP = 14;
/** The wall crosses the whole map, over four rows: one has to climb it. */
const [WALL_FRONT, WALL_BACK] = [7, 10];
/** Two flights a side, that meet in the middle of the wall. */
const [STAIR_START, STAIR_END] = [4, 17];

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

/** What crowns the wall: a block of old ice, taller than a Pokemon, split by the cold. */
function crown(): VoxelModel {
  const model = new VoxelModel();
  const cut = { sides: 6, slope: 0.2, top: 0.8 };
  boulder(model, [-5, 4], [17, 17, 52], GLACIER, { ...cut, seed: 71 });
  boulder(model, [10, -6], [13, 15, 36], GLACIER, { ...cut, seed: 74 });
  boulder(model, [-13, -14], [9, 8, 20], GLACIER, { ...cut, seed: 78 });
  model.paint((x, _y, z) => {
    const isCrack = Math.abs(x - 2 + Math.sin(z * 0.25) * 2.5) < 1 && z > 4 && z < 46;
    return isCrack ? "#33689e" : null;
  });
  return model;
}

/** Cut ice blocks, two rows and a cap of snow: cover on a wall one is pushed from. */
function merlon(): VoxelModel {
  const model = new VoxelModel();
  for (const [row, half] of [11, 10].entries()) {
    const bottom = row * 9;
    model.box([-half, -half, bottom], [half - 1, half - 1, bottom + 8], GLACIER[1]);
    model.box([-half, -half, bottom], [half - 1, half - 1, bottom], GLACIER[0]);
    model.box([row * 6 - 3, -half, bottom], [row * 6 - 3, half - 1, bottom + 8], GLACIER[0]);
    model.box([-half, 2 - row * 6, bottom], [half - 1, 2 - row * 6, bottom + 8], GLACIER[0]);
  }
  model.box([-10, -10, 18], [9, 9, 20], FROST);
  model.box([-7, -8, 21], [5, 6, 21], FROST);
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
const CROWN = own("couronne", "Vieille glace", 2, 2, crown);
const MERLON = own("creneau", "Créneau de glace", 1, 1, merlon);
const SHARDS = [
  own("seracs-1", "Séracs", 1, 6, () => shards(150, 5)),
  own("seracs-2", "Séracs", 1, 4.5, () => shards(112, 17)),
  own("seracs-3", "Séracs", 1, 3, () => shards(74, 31)),
] as const;
/** Columns of the middle of the wall, counted from the side of each team. */
const SNOW_PATCHES = new Set([2, 3, 8, 14, 18, 19]);
const FIR = { prop: kit("sapin-neige") };
const STONE = { prop: kit("rocher-neige") };

/** Read from the side of the first team: the other half is the same turned by half a turn. */
function fromFront(x: number, y: number): readonly [number, number] {
  return y < HEIGHT / 2 ? [x, y] : [WIDTH - 1 - x, HEIGHT - 1 - y];
}

const isWall = (y: number): boolean => y >= WALL_FRONT && y <= WALL_BACK;

/** Each side has its own stairs, two cells wide, against the wall; the rest is sheer. */
function heightAt(x: number, y: number): number {
  const [u, v] = fromFront(x, y);
  if (isWall(y)) {
    return TOP;
  }
  const step = Math.min(u - STAIR_START, STAIR_END - u);
  const isStair = (v === 5 || v === 6) && step >= 0;
  return isStair ? FOOT + 1 + step : FOOT;
}

function groundAt(x: number, y: number): string {
  const [u, v] = fromFront(x, y);
  if ((u + v < 3 || u - v > WIDTH - 4) && v < 3) {
    return " ";
  }
  if (isWall(y)) {
    // Ice from end to end; a few patches of snow along the middle to catch one's breath.
    return v === WALL_FRONT + 1 && SNOW_PATCHES.has(u) ? "s" : "i";
  }
  if (heightAt(x, y) > FOOT) {
    return "r";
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
    return { block: "ice", halves: distance < 3 ? TOP : TOP - 3 };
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
  "4,7": "m",
  "6,7": "m",
  "13,7": "m",
  "15,7": "m",
  "17,7": "m",
  "4,3": "s",
  "9,2": "s",
  "15,3": "s",
  "19,4": "s",
};

export const sheet: MapSheet = {
  id: "le-mur",
  name: "Le Mur",
  place: "Stade de Combat",
  intent:
    "Un rempart de glace haut de quatre cubes, d'un bord à l'autre : pour passer, il faut monter. Deux volées de marches par côté, et en haut, presque tout glisse. Une poussée, et on part jusqu'au vide ; seules quelques plaques de neige retiennent.",
  replaces: "le-mur",
  cast: [
    ["lapras", 7, 8, 1, "south"],
    ["jynx", 8, 5, 1, "east"],
    ["dewgong", 12, 2, 1, "south"],
    ["pikachu", 13, 9, 0, "north"],
    ["charizard", 10, 15, 0, "north"],
    ["snorlax", 14, 12, 0, "west"],
  ],
  draw: () => ({
    margin: 7,
    around: glacier,
    heights: drawn((x, y) => heightAt(x, y).toString(36)),
    grounds: drawn(groundAt),
    // The crown starts from its lower left cell.
    objects: drawn((x, y) => (x === 10 && y === 9 ? "C" : (MARKS[fromFront(x, y).join()] ?? "."))),
    legend: { C: { prop: CROWN }, m: { prop: MERLON }, s: STONE },
    spawns: {
      2: facing(rectangle(8, 0, 6, 2)),
      3: [rectangle(10, 0, 2, 2), rectangle(2, 8, 2, 2), rectangle(18, 8, 2, 2)],
      4: [...facing(rectangle(4, 0, 3, 1)), ...facing(rectangle(16, 4, 3, 1))],
      6: [
        ...facing(rectangle(7, 0, 2, 1)),
        ...facing(rectangle(7, 7, 2, 1)),
        ...facing(rectangle(17, 2, 2, 1)),
      ],
      12: [
        [8, 1],
        [1, 7],
        [13, 2],
        [3, 11],
        [20, 14],
        [9, 12],
      ].flatMap(([x = 0, y = 0]) => facing([{ x, y }])),
    },
  }),
};
