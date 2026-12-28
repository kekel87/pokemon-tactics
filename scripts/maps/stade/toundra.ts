import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { boulder, grain, limb, type Prop, type Ramp } from "../../voxel-props/kit.js";
import {
  across,
  type Cells,
  type Ground,
  isScattered,
  kit,
  type MapSheet,
  rectangle,
} from "../map-kit.js";

const ICE: Ramp = ["#4c7fb4", "#86bbde", "#c0e0ee"];
const BONE: Ramp = ["#8f7d68", "#c4b08c", "#e6d8b4"];
const PACKED: Ramp = ["#7fa3bd", "#a9c8d6", "#d3e4e6"];

const WIDTH = 24;
const HEIGHT = 16;
const CENTRE = [(WIDTH - 1) / 2, (HEIGHT - 1) / 2] as const;

/** Slabs of ice pushed up against each other where the lake cracked. */
function ridge(): VoxelModel {
  const model = new VoxelModel();
  const slabs = [
    [-8, 6, 15, 36, 5],
    [8, -4, 14, 30, 11],
    [-9, -12, 10, 20, 17],
    [12, 13, 9, 16, 23],
  ] as const;
  for (const [x, y, half, height, seed] of slabs) {
    boulder(model, [x, y], [half, half * 0.62, height], ICE, {
      sides: 5,
      slope: 0.25,
      top: 1,
      seed,
    });
  }
  return model;
}

/** The ribs of something enormous, half taken by the snow: one can guess its back and its tusks. */
function bones(): VoxelModel {
  const model = new VoxelModel();
  const mark: VoxelColor = "#ff00ff";
  limb(model, [-44, 0, 44], [0, 0, 58], 4, 5, mark);
  limb(model, [0, 0, 58], [40, 0, 40], 5, 3, mark);
  for (let rib = 0; rib < 6; rib++) {
    const x = -36 + rib * 14;
    const top = 58 - Math.abs(x + 2) * 0.32;
    const reach = 21 - Math.abs(x + 2) * 0.12;
    for (const side of [-1, 1]) {
      const bend = [x + 1, side * reach, top * 0.55] as const;
      limb(model, [x, 0, top], bend, 3.4, 3, mark);
      limb(model, bend, [x + 3, side * (reach - 6), 0], 3, 2, mark);
    }
  }
  // The skull rests at the front, two long tusks curling up.
  boulder(model, [54, 0], [13, 11, 26], [mark, mark, mark], { seed: 9, sides: 7 });
  for (const side of [-1, 1]) {
    limb(model, [62, side * 7, 9], [80, side * 13, 8], 3.4, 2.8, mark);
    limb(model, [80, side * 13, 8], [90, side * 9, 24], 2.8, 1.4, mark);
    model.box([64, side * 5 - 2, 14], [68, side * 5 + 1, 18], "#4a3f3a");
  }
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== mark) {
      return null;
    }
    const isLit = !model.has(x, y, z + 1);
    return isLit ? BONE[2] : model.has(x, y, z - 1) ? BONE[1] : BONE[0];
  });
  return model;
}

/** Blocks of packed snow, a low tunnel, and the light of a fire inside. */
function igloo(): VoxelModel {
  const model = new VoxelModel();
  const radius = 22;
  for (let x = -24; x < 24; x++) {
    for (let y = -24; y < 24; y++) {
      for (let z = 0; z < 24; z++) {
        const [u, v] = [x + 0.5, y + 0.5];
        const isDome = Math.hypot(u, v, z * 1.05) < radius;
        const isTunnel = v < 0 && Math.hypot(u, z) < 10;
        if (!isDome && !isTunnel) {
          continue;
        }
        if (v < -8 && Math.hypot(u, z) < 6.5) {
          if (v > -14) {
            model.set(x, y, z, z < 3 ? "#ffd36b" : "#e8892f");
          }
          continue;
        }
        const row = z >> 2;
        const turn = Math.floor(((Math.atan2(v, u) + Math.PI) * radius) / 7 + (row & 1) * 0.5);
        const isJoint = z % 5 === 4;
        const tone = grain(turn, Math.floor(z / 5), 3);
        model.set(x, y, z, isJoint ? PACKED[0] : tone < 0.35 ? PACKED[1] : PACKED[2]);
      }
    }
  }
  return model;
}

const own = (
  id: string,
  name: string,
  footprint: Prop["footprint"],
  height: number,
  build: () => VoxelModel,
): Prop => ({ id: `toundra-${id}`, name, family: "Glace", note: "", footprint, height, build });
const RIDGE = own("crete", "Glace soulevée", [2, 2], 1.5, ridge);
const BONES = { prop: own("ossements", "Ossements géants", [8, 2], 2.5, bones) };
const IGLOO = { prop: own("igloo", "Igloo", [2, 2], 1, igloo) };
const TUFTS = { prop: kit("herbes-seches"), isTallGrass: true } as const;
const STONE = { prop: kit("rocher-neige") };
const FIR = { prop: kit("sapin-neige") };
const GREEN_FIR = { prop: kit("sapin") };
const FIRE = { prop: kit("arene-feu") };

/** Read from the side of the first team: the other half is the same turned by half a turn. */
function fromFront(x: number, y: number): readonly [number, number] {
  return y < HEIGHT / 2 ? [x, y] : [WIDTH - 1 - x, HEIGHT - 1 - y];
}

/** 1 on the shore of the lake, less on the ice. */
const lakeAt = (x: number, y: number): number =>
  Math.hypot((x - CENTRE[0]) / 7.6, (y - CENTRE[1]) / 4.3);
const outlineAt = (x: number, y: number): number =>
  Math.hypot(((x - CENTRE[0]) / 12.4) ** 2, ((y - CENTRE[1]) / 8.4) ** 2);

/** Where the wind sweeps the snow away, stones and dry grass show. */
const windAt = (u: number, v: number): number =>
  Math.sin(u * 0.75 + v * 0.55) + Math.sin(u * 0.3 - v * 1.1 + 2);

const HOLES = new Set(["6,6", "7,6", "6,7", "7,7", "14,5", "15,5"]);

function groundAt(x: number, y: number): string {
  const [u, v] = fromFront(x, y);
  if (outlineAt(x, y) > 1) {
    return " ";
  }
  if (HOLES.has(`${u},${v}`)) {
    return "W";
  }
  return lakeAt(x, y) < 1 ? "i" : windAt(u, v) > 0.1 ? "r" : "S";
}

function heightAt(x: number, y: number): number {
  const [u, v] = fromFront(x, y);
  const lake = lakeAt(x, y);
  return lake < 1 ? 2 : lake < 1.3 || windAt(u + 3, v + 1) < 0.2 ? 3 : 4;
}

const STONES = new Set(["10,2", "15,1", "4,4", "19,5", "11,4", "21,3"]);

function objectAt(x: number, y: number): string {
  const [u, v] = fromFront(x, y);
  // The ridge starts from its lower left cell.
  if (x === 11 && y === 8) {
    return "R";
  }
  if (STONES.has(`${u},${v}`)) {
    return "o";
  }
  // Nothing tall in front of the igloo, nor of the bones across the lake.
  const isView = u < 8 && v < 3;
  return !isView && groundAt(x, y) === "r" && grain(u, v, 14) < 0.5 ? "h" : ".";
}

/** The plain goes on, then the edge of the taiga. */
function plain(x: number, y: number, distance: number): Ground | null {
  if (distance > 5.6 + grain(x >> 1, y >> 1, 5) * 2) {
    return null;
  }
  const wind = windAt(x, y);
  const halves = distance < 2 ? 3 : wind > 0.4 ? 4 : 3;
  const ground = { block: wind > 0.5 ? "rock" : "packed-snow", halves };
  const isCamp = Math.abs(x - 1) < 4 && y < 1;
  const isGrave = Math.abs(x - 19) < 7 && y > HEIGHT - 3;
  if (distance < 1.6 || (distance < 4.4 && (isCamp || isGrave))) {
    return ground;
  }
  if (!isScattered(x, y, 1, 27)) {
    return ground;
  }
  return { ...ground, object: grain(x, y, 3) < 0.25 ? GREEN_FIR : FIR };
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];

export const sheet: MapSheet = {
  id: "toundra",
  isShipped: true,
  name: "Toundra",
  place: "Stade de Combat",
  intent:
    "Une plaine ouverte autour d'un lac gelé. Par la glace, c'est tout droit, mais une poussée fait glisser jusqu'aux trous d'eau noire. Par la rive, c'est long, avec des pierres et des herbes sèches pour se couvrir.",
  replaces: "toundra",
  cast: [
    ["mamoswine", 8, 2, 1, "south"],
    ["sneasel", 13, 4, 1, "south"],
    ["dewgong", 9, 6, 1, "south"],
    ["pikachu", 12, 12, 0, "north"],
    ["arcanine", 15, 13, 0, "north"],
    ["snorlax", 13, 10, 0, "north"],
  ],
  draw: () => ({
    margin: 7,
    around: plain,
    scenery: [
      { ...IGLOO, x: 0, y: -1 },
      { ...FIRE, x: 3, y: -1 },
      { ...BONES, x: 15, y: 20 },
    ],
    heights: drawn((x, y) => String(heightAt(x, y))),
    grounds: drawn(groundAt),
    objects: drawn(objectAt),
    legend: { R: { prop: RIDGE }, o: STONE, h: TUFTS },
    spawns: {
      2: facing(rectangle(8, 0, 6, 2)),
      3: [rectangle(20, 12, 4, 1), rectangle(9, 0, 4, 1), rectangle(4, 14, 4, 1)],
      4: [...facing(rectangle(6, 15, 3, 1)), ...facing(rectangle(0, 3, 3, 1))],
      6: [
        ...facing(rectangle(19, 2, 2, 1)),
        ...facing(rectangle(21, 12, 2, 1)),
        ...facing(rectangle(12, 15, 2, 1)),
      ],
      12: [
        [6, 14],
        [10, 13],
        [3, 6],
        [2, 2],
        [22, 6],
        [15, 14],
      ].flatMap(([x = 0, y = 0]) => facing([{ x, y }])),
    },
  }),
};
