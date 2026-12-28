import { VoxelPart } from "../../../packages/view-core/src/voxel-parts.js";
import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { partOf } from "../../voxel-parts.js";
import { boulder, grain, limb, type Prop, type Ramp, randomOf } from "../../voxel-props/kit.js";
import { across, type Cells, halfTurn, kit, type MapSheet, rectangle } from "../map-kit.js";

const STONE: Ramp = ["#3f3a52", "#5b5470", "#7f7690"];
const EARTH: Ramp = ["#4a3b48", "#6b5560", "#927781"];
const VIOLET: Ramp = ["#6a3fb0", "#9a68de", "#d3aefa"];
const TEAL: Ramp = ["#1f7f8c", "#3bb6b4", "#9deedd"];

const SIDE = 18;
const CELL = 24;
const WALL_HEIGHT = 118;
/** How far the rock goes back behind the edge of the ground. */
const WALL_DEPTH = 26;
/** What a sunk wall leaves above the ground. */
const WALL_RIM = 5;

/** Long faceted needles thrown out of one point, the middle one the longest. */
function needles(
  model: VoxelModel,
  [x, y, z]: readonly [number, number, number],
  tips: readonly (readonly [number, number, number, number])[],
  ramp: Ramp,
): void {
  for (const [dx, dy, dz, radius] of tips) {
    const length = Math.hypot(dx, dy, dz);
    const steps = Math.ceil(length * 1.4);
    for (let step = 0; step <= steps; step++) {
      const along = step / steps;
      const reach = along < 0.7 ? radius : (radius * (1 - along)) / 0.3;
      const [cx, cy, cz] = [x + dx * along, y + dy * along, Math.round(z + dz * along)];
      for (let u = Math.floor(cx - reach); u <= cx + reach; u++) {
        for (let v = Math.floor(cy - reach); v <= cy + reach; v++) {
          const [a, b] = [u + 0.5 - cx, v + 0.5 - cy];
          if (Math.max(Math.abs(a), Math.abs(a) * 0.5 + Math.abs(b) * 0.87) <= reach && cz >= 0) {
            const facet = a + b * 0.6 > reach * 0.35 ? 0 : a - b < -reach * 0.2 ? 2 : 1;
            model.set(u, v, cz, partOf(ramp[facet], VoxelPart.Shining));
          }
        }
      }
    }
  }
}

/** The heart of the cave, on its islet: it lights the four corridors. */
function heart(): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 0], [23, 22, 13], STONE, { seed: 41, sides: 8 });
  needles(
    model,
    [0, 0, 6],
    [
      [3, 2, 62, 8],
      [-15, 4, 40, 6],
      [14, -7, 38, 5.5],
      [4, 16, 32, 5],
      [-7, -14, 27, 4.5],
      [18, 10, 20, 3.5],
    ],
    VIOLET,
  );
  needles(
    model,
    [2, -4, 5],
    [
      [2, -14, 18, 3.2],
      [-16, -7, 15, 2.8],
      [-13, 14, 14, 2.6],
    ],
    TEAL,
  );
  return model;
}

/** A mass of dark rock between two corridors, and what grew in its cracks. */
function massif(columns: number, rows: number, seed: number): VoxelModel {
  const model = new VoxelModel();
  const [width, depth] = [columns * CELL, rows * CELL];
  const random = randomOf(seed);
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [x, y] = [(column + 0.5) * CELL - width / 2, (row + 0.5) * CELL - depth / 2];
      const isCore = (column + row) % 2 === 0;
      boulder(model, [x, y], [14.5, 14.5, 27 + random() * 12], isCore ? STONE : EARTH, {
        seed: seed + column * 5 + row,
        sides: 6,
        slope: 0.16,
        top: 0.5,
      });
    }
  }
  // Nothing sticks out over the corridors.
  for (const [x, y, z] of model.positions()) {
    if (Math.abs(x + 0.5) > width / 2 || Math.abs(y + 0.5) > depth / 2) {
      model.remove(x, y, z);
    }
  }
  for (let column = 0; column < columns; column += 2) {
    const x = (column + 0.6) * CELL - width / 2;
    const y = (random() - 0.5) * (depth - 26);
    const size = 0.8 + random() * 0.4;
    needles(
      model,
      [x, y, 22],
      [
        [2, 1, 27 * size, 4.4],
        [-9, 3, 21 * size, 3.2],
        [8, -5, 19 * size, 3],
      ],
      column % 4 === 0 ? VIOLET : TEAL,
    );
  }
  return model;
}

/**
 * One side of the cave: broken slabs of rock from the ground to the vault, which leans over the
 * edge. The inner face is on the side of negative `y`. Each slab keeps one tone and one depth.
 */
function caveWall(seed: number, dress: (model: VoxelModel) => void): VoxelModel {
  const model = new VoxelModel();
  const half = (SIDE * CELL) / 2;
  const random = randomOf(seed);
  const slabs = Array.from({ length: 120 }, () => ({
    x: (random() - 0.5) * 2 * (half + 20),
    z: random() * WALL_HEIGHT,
    depth: random(),
    tone: random(),
  }));
  for (let x = -half - WALL_DEPTH; x < half + WALL_DEPTH; x += 2) {
    for (let z = 0; z < WALL_HEIGHT; z += 2) {
      let slab = slabs[0];
      let nearest = Number.POSITIVE_INFINITY;
      for (const candidate of slabs) {
        const far = Math.abs(candidate.x - x) + Math.abs(candidate.z - z) * 0.55;
        if (far < nearest) {
          nearest = far;
          slab = candidate;
        }
      }
      const { depth = 0, tone = 0 } = slab ?? {};
      const vault = Math.max(0, z - 66) ** 1.35 * 0.13;
      // Straight at both ends: the top is the rim left on the ground once the wall is down.
      const isRim = z < WALL_RIM + 1 || z > WALL_HEIGHT - WALL_RIM - 3;
      const front = isRim ? 0 : Math.round(4 + depth * 12 - vault);
      const ramp = tone > 0.55 ? EARTH : STONE;
      const shade = z > 92 || depth > 0.72 ? 0 : depth < 0.3 ? 2 : 1;
      model.box([x, front, z], [x + 1, WALL_DEPTH, z + 1], isRim ? STONE[0] : ramp[shade]);
    }
  }
  dress(model);
  return model;
}

/** Points of stone under the vault. */
function stalactites(model: VoxelModel, xs: readonly number[]): void {
  for (const [index, x] of xs.entries()) {
    const length = 26 + (index % 3) * 13;
    limb(model, [x, -2, 104], [x, -4, 104 - length], 7, 1, EARTH[1]);
    limb(model, [x + 9, 0, 104], [x + 10, -1, 104 - length * 0.55], 4.5, 0.8, EARTH[0]);
  }
}

/** Crystals growing out of the wall, into the cave. */
function vein(model: VoxelModel, x: number, z: number, ramp: Ramp, size: number): void {
  needles(
    model,
    [x, 8, z],
    [
      [2, -15, 26 * size, 5 * size],
      [-13 * size, -12, 15 * size, 3.6 * size],
      [14 * size, -13, 14 * size, 3.4 * size],
      [7, -14, -9 * size, 2.8 * size],
    ],
    ramp,
  );
}

/** A spring that falls from the vault, in bands of light and shade. */
function fall(model: VoxelModel, x: number): void {
  for (let u = -15; u <= 15; u++) {
    const band = grain(u >> 1, 3, 8);
    const color: VoxelColor = band < 0.3 ? TEAL[0] : band < 0.75 ? TEAL[1] : TEAL[2];
    model.box([x + u, -3 + (Math.abs(u) >> 3), 0], [x + u, 12, 78], color);
  }
  for (let u = -19; u <= 19; u += 3) {
    const height = 3 + Math.round(grain(u, 1, 2) * 5);
    model.box([x + u, -7, 0], [x + u + 2, -2, height], TEAL[2]);
  }
}

const own = (
  id: string,
  name: string,
  footprint: Prop["footprint"],
  height: number,
  build: () => VoxelModel,
): Prop => ({
  id: `grotte-exigue-${id}`,
  name,
  family: "Grotte",
  note: "",
  footprint,
  height,
  build,
});
const HEART = own("coeur", "Cœur de cristal", [2, 2], 2.5, heart);
const RIDGE = own("massif", "Massif", [5, 3], 1.5, () => massif(5, 3, 60));
const PILLAR = own("pilier", "Pilier", [2, 2], 1.5, () => massif(2, 2, 90));
const LEDGE = own("banc", "Banc rocheux", [3, 2], 1.5, () => massif(3, 2, 47));
const ROCK = own("roche", "Roche sombre", [1, 1], 1.5, () => massif(1, 1, 33));
const wall = (id: string, seed: number, dress: (model: VoxelModel) => void) => ({
  prop: own(`paroi-${id}`, "Paroi", [1, 1], 5, () => caveWall(seed, dress)),
  keep: WALL_RIM,
  offset: 0,
});

/** What stands in the upper half: letter, lower left cell, size. The lower half is the same, turned. */
const STANDING = [
  ["A", 11, 4, 5, 3],
  ["B", 7, 3, 2, 2],
  ["B", 13, 7, 2, 2],
  ["C", 1, 7, 3, 2],
  ["b", 10, 3, 1, 1],
  ["b", 17, 3, 1, 1],
  ["b", 13, 1, 1, 1],
  ["b", 4, 0, 1, 1],
  ["b", 5, 8, 1, 1],
  ["x", 0, 0, 1, 1],
  ["x", 17, 0, 1, 1],
  ["x", 2, 2, 1, 1],
  ["s", 17, 6, 1, 1],
  ["s", 0, 5, 1, 1],
  ["m", 9, 5, 1, 1],
  ["m", 12, 8, 1, 1],
  ["c", 1, 3, 1, 1],
  ["t", 16, 8, 1, 1],
] as const;
const OBJECTS = new Map<string, string>([
  // On its islet, in the middle of the pool.
  ["8,9", "H"],
  ...STANDING.flatMap(([letter, x, y, width, height]): [string, string][] => [
    [`${x},${y}`, letter],
    [`${SIDE - x - width},${SIDE - 2 - y + height}`, letter],
  ]),
]);
const objectAt = (x: number, y: number): string => OBJECTS.get(`${x},${y}`) ?? ".";
const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: SIDE }, (_, y) =>
    Array.from({ length: SIDE }, (__, x) => pick(x, y)).join(""),
  );
const facing = (cells: Cells): Cells[] => [cells, across(cells, SIDE, SIDE)];

export const sheet: MapSheet = {
  id: "grotte-exigue",
  isShipped: true,
  name: "Grotte Exiguë",
  place: "Stade de Combat",
  intent:
    "Des boyaux d'une ou deux cases, taillés entre des massifs, autour d'un cristal géant posé sur l'eau. En bas, on se croise mal et on se surprend aux angles ; sur les deux corniches, on voit tout le monde, et tout le monde vous voit.",
  replaces: "cramped-cave",
  cast: [
    ["golbat", 9, 3, 1, "south"],
    ["onix", 4, 3, 1, "south"],
    ["sableye", 8, 1, 1, "south"],
    ["pikachu", 9, 16, 0, "north"],
    ["marowak", 6, 9, 0, "east"],
    ["machamp", 14, 13, 0, "north"],
  ],
  draw: () => ({
    heights: halfTurn([
      "222222222222222222",
      "222222222222222222",
      "224444222222222222",
      "224444322222222222",
      "224444222222222222",
      "222232222222222222",
      "222222222222222222",
      "222222222222222222",
      "222222222222222222",
    ]),
    grounds: halfTurn([
      "RRRRRRRRRRRRRRRRRR",
      "RRRRRRRRRRRRRRRRRR",
      "RRNNNNRRRRRRRRRRRR",
      "RRNNNNRRRRRRRRRRRR",
      "RRNNNNRRRRRRRRRRRR",
      "RRRRRRRRRRRRRRRRRR",
      "RRRRRRRwwwwRRRRRRR",
      "RRRRRRwWWWWwRRRRRR",
      "RRRRRRwWRRWwRRRRRR",
    ]),
    objects: drawn(objectAt),
    legend: {
      H: { prop: HEART },
      A: { prop: RIDGE },
      B: { prop: PILLAR },
      C: { prop: LEDGE },
      b: { prop: ROCK },
      x: { prop: kit("cristaux") },
      s: { prop: kit("stalagmites") },
      m: { prop: kit("champignons-lueur") },
      t: { prop: kit("rochers-tas") },
      c: { prop: kit("wagonnet") },
    },
    walls: {
      "x-min": wall("ouest", 3, (model) => {
        stalactites(model, [-170, -96, 40, 150]);
        vein(model, -40, 30, VIOLET, 1.2);
        vein(model, 118, 52, TEAL, 0.9);
      }),
      "y-min": wall("nord", 8, (model) => {
        stalactites(model, [-150, -60, 92, 176]);
        fall(model, 10);
        vein(model, -106, 40, VIOLET, 1.1);
      }),
      "x-max": wall("est", 13, (model) => {
        stalactites(model, [-140, -30, 70, 168]);
        vein(model, 20, 36, TEAL, 1.2);
        vein(model, -92, 56, VIOLET, 0.9);
      }),
      "y-max": wall("sud", 21, (model) => {
        stalactites(model, [-176, -84, 16, 130]);
        vein(model, 74, 32, VIOLET, 1.3);
        vein(model, -128, 48, TEAL, 0.9);
      }),
    },
    spawns: {
      2: facing(rectangle(6, 0, 6, 1)),
      3: [rectangle(14, 16, 4, 1), rectangle(0, 8, 4, 1), rectangle(10, 0, 4, 1)],
      4: [...facing(rectangle(6, 17, 3, 1)), ...facing(rectangle(15, 9, 3, 1))],
      6: [
        ...facing(rectangle(7, 17, 2, 1)),
        ...facing(rectangle(0, 12, 2, 1)),
        ...facing(rectangle(16, 13, 2, 1)),
      ],
      12: [
        [12, 6],
        [5, 16],
        [11, 17],
        [17, 10],
        [16, 13],
        [8, 4],
      ].flatMap(([x = 0, y = 0]) => facing([{ x, y }])),
    },
  }),
};
