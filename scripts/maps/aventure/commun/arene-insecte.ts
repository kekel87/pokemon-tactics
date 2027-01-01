import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import {
  blob,
  grain,
  limb,
  type Prop,
  paintBark,
  type Ramp,
  shade,
} from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { kit, type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 66;
const BARK: Ramp = ["#4a3024", "#6e4a31", "#966941"];
const TIMBER: Ramp = ["#573a28", "#7d5636", "#a87a4a"];
const HEART: Ramp = ["#b98a50", "#dcb273", "#f3d79c"];
const AMBER: Ramp = ["#b8701f", "#dd9833", "#f6c65e"];
const WAX = "#8a5a24";
const OLIVE: Ramp = ["#55602c", "#7b8a3c", "#aab456"];
const SILK: Ramp = ["#c3b391", "#e6dabb", "#fbf5e2"];
const COCOON: Ramp = ["#a8894e", "#d2b677", "#eed9a2"];
const RUST: Ramp = ["#9a4326", "#c9653a", "#e9975a"];
const DARK = "#2e2019";
/** Placeholders, painted over by `shade` and `paintBark`. */
const [MATTER, WOOD]: readonly [VoxelColor, VoxelColor] = ["#ff00ff", "#ff00fe"];
const CAP: readonly VoxelColor[] = [BARK[0], BARK[1], TIMBER[1], TIMBER[2]];

/** The cell of a comb a point falls in: a number of its own, and how far its edge is. */
function combAt(a: number, b: number, size: number): { readonly id: number; readonly rim: number } {
  const [wide, high] = [size * Math.sqrt(3), size * 1.5];
  const row = Math.round(b / high);
  const near = [row - 1, row, row + 1]
    .flatMap((line) => {
      const shift = line % 2 === 0 ? 0 : wide / 2;
      const column = Math.round((a - shift) / wide);
      return [column - 1, column, column + 1].map((slot) => ({
        far: Math.hypot(a - shift - slot * wide, b - line * high),
        id: grain(slot, line, 11),
      }));
    })
    .sort((one, other) => one.far - other.far);
  const [first, second] = [near[0], near[1]];
  return { id: first?.id ?? 0, rim: ((second?.far ?? 0) - (first?.far ?? 0)) / 2 };
}

/** Trunks for posts; between them boards, then panes of amber set like a comb. */
function hall(a: number, b: number): VoxelColor {
  const beat = ((a % 48) + 48) % 48;
  if (beat < 7) {
    const isKnot = b % 29 === 11 && beat > 1 && beat < 5;
    return isKnot || beat === 6 ? BARK[0] : beat === 1 || beat === 2 ? BARK[2] : BARK[1];
  }
  if (b < 17 || b > 58) {
    const isJoint = b % 6 === 5 || (b === 16 && beat % 2 === 0);
    return b === 16 || b === 59 ? TIMBER[2] : isJoint ? TIMBER[0] : TIMBER[1];
  }
  const { id, rim } = combAt(beat - 27.5, b - 37.5, 7);
  return rim < 1 ? WAX : id > 0.72 ? AMBER[2] : id < 0.22 ? AMBER[0] : AMBER[1];
}

const STAND: StandLook = {
  // A row of cells between two rails.
  parapet: (a, b) => {
    if (b < 3 || b > 11) {
      return b > 12 ? TIMBER[2] : b < 2 ? BARK[0] : TIMBER[0];
    }
    const { id, rim } = combAt(a, b - 7, 5.2);
    return rim < 0.8 ? BARK[0] : id > 0.7 ? AMBER[1] : TIMBER[1];
  },
  step: [TIMBER[0], TIMBER[1]],
  seat: [OLIVE[1], OLIVE[0]],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: hall },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: hall });

/** A web stretched in a corner, its threads going from `u`, `z` towards one side and down. */
function cornerWeb(sheet: WallSheet, u: number, z: number, side: 1 | -1, reach: number): void {
  sheet.rect(
    side > 0 ? u : u - reach,
    z - reach,
    reach,
    reach,
    (a, b) => {
      const [x, y] = [side > 0 ? a + 0.5 : reach - a - 0.5, reach - b - 0.5];
      const far = Math.hypot(x, y);
      const turn = Math.atan2(y, x) / (Math.PI / 2);
      const ray = turn * 4;
      const isRay = Math.abs(ray - Math.round(ray)) * far * 0.39 < 0.6;
      // Between two rays a thread hangs a little towards the corner.
      const slack = Math.abs((ray % 1) - 0.5) * 2;
      const ring = (far / (0.9 + slack * 0.1)) % 9;
      const edge = reach * (0.82 + 0.18 * slack);
      return far > edge ? null : isRay || ring < 1.3 ? SILK[2] : null;
    },
    2,
  );
}

/** A ladybird seen from above, on a cell of wax. */
function beetleSign(sheet: WallSheet, u: number, z: number, radius: number, out: number): void {
  sheet.rect(
    u - radius,
    z - radius,
    radius * 2,
    radius * 2,
    (a, b) => {
      const [x, y] = [a - radius + 0.5, b - radius + 0.5];
      // A hexagon standing on a point.
      const far = Math.max(Math.abs(x) / 0.88, (Math.abs(x) * 0.5 + Math.abs(y) * 0.88) / 0.88);
      if (far > radius) {
        return null;
      }
      if (far > radius - 1.8) {
        return BARK[0];
      }
      const unit = radius / 11;
      const shell = Math.hypot(x / (5.6 * unit), (y + 1.5 * unit) / (6 * unit));
      const isHead = Math.hypot(x / (3 * unit), (y - 4.6 * unit) / (2.4 * unit)) < 1;
      const isSpot = Math.hypot(Math.abs(x) - 2.9 * unit, y + 1.6 * unit) < 1.5 * unit;
      return shell < 1
        ? Math.abs(x) < 0.7 || isSpot
          ? DARK
          : "#c4492c"
        : isHead
          ? DARK
          : AMBER[2];
    },
    out,
  );
}

/** Cells of wax hanging from a beam in a heavy drop, some full of honey, some sealed with silk. */
function greatComb(
  sheet: WallSheet,
  u: number,
  z: number,
  [wide, high]: readonly [number, number],
  size: number,
): void {
  sheet.rect(
    u - wide / 2,
    z - high,
    wide,
    high,
    (a, b) => {
      const [x, y] = [a - wide / 2 + 0.5, high - b - 0.5];
      const drop = (x / (wide / 2)) ** 2 + (y / high) ** 2.4;
      const { id, rim } = combAt(x, y, size);
      const edge = 0.94 + Math.sin(x * 0.35) * 0.03;
      if (drop > edge) {
        return null;
      }
      if (drop > edge - 0.07 || rim < size * 0.16) {
        return rim < size * 0.16 && drop < 0.8 ? AMBER[1] : WAX;
      }
      if (id > 0.8) {
        return rim < size * 0.34 ? SILK[0] : SILK[1];
      }
      const isDeep = rim < size * 0.36;
      return id > 0.3 ? (isDeep ? AMBER[0] : AMBER[2]) : isDeep ? DARK : "#5f3a1c";
    },
    5,
  );
}

/** A bough along the top of a wall, moss on it, and a few leaves that hang. */
function bough(model: VoxelModel, from: number, to: number, z: number, seed: number): void {
  const middle = (from + to) / 2;
  limb(model, [from, -3, z - 3], [middle, -5, z + 1], 3.4, 2.8, WOOD);
  limb(model, [middle, -5, z + 1], [to, -3, z - 2], 2.8, 2.2, WOOD);
  for (let x = from + 5; x < to; x += 13) {
    const size = 2.4 + grain(x, seed, 1) * 1.8;
    blob(model, [x, -5, z + 2], [size * 1.9, 3.4, size * 0.8], MATTER);
    if (grain(x, seed, 2) > 0.45) {
      blob(model, [x + 3, -5, z - 5], [2.2, 1.6, 4], MATTER);
    }
  }
  shade(model, MATTER, OLIVE, { seed, rough: 0.2 });
  paintBark(model, WOOD, BARK, seed);
}

/** The way in: a door cut in a hollow trunk, a ladybird over it. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(
    -40,
    0,
    80,
    60,
    (a, b) => {
      const x = Math.abs(a - 39.5);
      // The trunk flares at the foot and opens again under the roof.
      const half = 33 + 7 * Math.max(0, 1 - b / 14) ** 2 + 5 * Math.max(0, (b - 50) / 14) ** 2;
      const strip = Math.round(a / 5 + Math.sin(b * 0.08) * 0.8);
      const tone = grain(strip, b >> 4, 5);
      return x > half ? null : tone < 0.3 ? BARK[0] : tone > 0.75 ? BARK[2] : BARK[1];
    },
    5,
  );
  sheet.rect(
    -25,
    0,
    50,
    50,
    (a, b) => {
      const [x, y] = [a - 24.5, b - 24];
      const far = b < 24 ? Math.abs(x) : Math.hypot(x, y);
      if (far > 25) {
        return null;
      }
      if (far > 22 || Math.abs(x) < 1) {
        return far > 22 ? HEART[1] : BARK[0];
      }
      if (b > 20 && b < 40 && Math.hypot(Math.abs(x) - 11, y - 4) < 7) {
        return Math.hypot(Math.abs(x) - 11, y - 4) > 5.4 ? BARK[0] : AMBER[2];
      }
      return a % 6 === 2 ? TIMBER[0] : b === 8 || b === 9 ? TIMBER[0] : TIMBER[2];
    },
    5,
  );
  beetleSign(sheet, 0, 49, 11, 8);
  for (const side of [-1, 1] as const) {
    bough(model, side < 0 ? -160 : 46, side < 0 ? -46 : 160, 55, side + 4);
    cornerWeb(sheet, side * 42, 53, side, 36);
  }
  return model;
}

/** Behind the champion: the great comb, hung between two old trees and their webs. */
function combWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-66, 0, 132, 60, (a, b) => (b < 4 ? BARK[0] : (a + 3) % 11 < 1 ? DARK : "#4d3626"), 1);
  for (const side of [-1, 1] as const) {
    const u = side * 66;
    limb(model, [u, -2, 0], [u + side * 2, -2, 54], 7.5, 5, WOOD);
    limb(model, [u, -2, 6], [u - side * 9, -5, 0.5], 4, 2, WOOD);
    limb(model, [u, -2, 6], [u + side * 10, -5, 0.5], 4, 2, WOOD);
  }
  paintBark(model, WOOD, BARK, 8);
  greatComb(sheet, 0, 59, [98, 50], 8);
  // Honey runs from the lowest cells.
  for (const [u, z, long] of [
    [-13, 11, 5],
    [4, 10, 7],
    [21, 15, 6],
  ] as const) {
    limb(model, [u, -6, z], [u, -6, z - long], 1.4, 1.8, AMBER[2]);
  }
  for (const side of [-1, 1] as const) {
    bough(model, side < 0 ? -160 : 64, side < 0 ? -64 : 160, 55, side + 9);
    cornerWeb(sheet, side * 74, 53, side, 40);
    for (const [away, z] of [
      [120, 36],
      [140, 42],
    ] as const) {
      hangingCocoon(model, side * away, z);
    }
  }
  return model;
}

/** A cocoon that sleeps at the end of its thread. */
function hangingCocoon(model: VoxelModel, u: number, z: number): void {
  model.box([u, -6, z], [u, -6, 58], SILK[2]);
  blob(model, [u + 0.5, -6, z - 4], [5, 4.5, 9], MATTER);
  shade(model, MATTER, COCOON, { rough: 0, light: 0.4, shade: -0.2 });
}

const LOG = 3;

/** A hollow trunk lying on the ground: bark, moss on its back, a fungus or two. */
function hollowLog(): VoxelModel {
  const model = new VoxelModel();
  const half = (LOG * CELL) / 2;
  for (let x = -half + 1; x < half - 1; x++) {
    const bend = Math.sin((x / half) * 2.2) * 1.2;
    const radius = 10.6 + Math.sin(x * 0.13) * 0.7 + (Math.abs(x) > half - 5 ? 0.6 : 0);
    for (let y = -12; y < 12; y++) {
      for (let z = 0; z < 24; z++) {
        const [v, w] = [y + 0.5 - bend, z + 0.5 - 10.4];
        const far = Math.hypot(v, w);
        if (far > radius) {
          continue;
        }
        const isOpen = far < 7 && Math.abs(x) > half - 16;
        if (isOpen) {
          continue;
        }
        const strip = Math.round((Math.atan2(w, v) * 11) / Math.PI);
        const tone = grain(strip, x >> 3, 6);
        const isEnd = Math.abs(x + 0.5) > half - 2;
        const isMoss = w > radius * (0.62 + grain(x >> 2, y >> 2, 3) * 0.5);
        const bark = tone < 0.3 ? BARK[0] : tone > 0.78 ? BARK[2] : BARK[1];
        const wood = far < 8 ? HEART[0] : Math.round(far) % 2 === 0 ? HEART[2] : HEART[1];
        const inside = far < 8.2 ? DARK : bark;
        model.set(x, y, z, isEnd && far > 7 ? wood : isMoss ? OLIVE[1] : inside);
      }
    }
  }
  limb(model, [14, -3, 18], [20, -7, 25], 2.4, 1.8, BARK[1]);
  blob(model, [20, -7, 25.5], [1.8, 1.8, 0.8], HEART[1]);
  for (const [x, y, size] of [
    [-14, -11, 3.6],
    [-9, -11, 2.6],
    [6, 10, 3.4],
  ] as const) {
    blob(model, [x, y, 11], [size, 2.6, 1.3], RUST[2]);
    blob(model, [x, y, 10], [size - 0.8, 2, 0.8], SILK[1]);
  }
  for (const [x, y] of [
    [-22, 0],
    [2, 3],
  ] as const) {
    blob(model, [x, y, 20.5], [6, 4.5, 2], OLIVE[2]);
  }
  return model;
}

/** A stump sawn low, its rings in sight: one leans on it or shoots over. */
function stump(): VoxelModel {
  const model = new VoxelModel();
  const top = 12;
  for (let z = 0; z <= top; z++) {
    const reach = 8.2 + 2.4 * Math.max(0, 1 - z / 6) ** 2;
    blob(model, [0, 0, z + 0.5], [reach, reach, 0.6], WOOD);
  }
  for (let root = 0; root < 5; root++) {
    const angle = root * 1.257 + 0.5;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    limb(model, [u * 7, v * 7, 4], [u * 11, v * 11, 0.5], 2.6, 1.2, WOOD);
  }
  paintBark(model, WOOD, BARK, 4);
  for (let x = -9; x < 9; x++) {
    for (let y = -9; y < 9; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far < 8.2) {
        const isCrack = Math.abs(x - y * 0.4) < 0.6 && y > 1;
        const ring = Math.floor(far / 1.4) % 2 === 0 ? HEART[2] : HEART[1];
        model.set(x, y, top, far > 7 ? BARK[2] : isCrack || far < 1 ? HEART[0] : ring);
      }
    }
  }
  blob(model, [-7, -7, 3], [3.4, 3, 2.6], OLIVE[1]);
  blob(model, [-7, -7.5, 4.6], [2.2, 2, 1.4], OLIVE[2]);
  return model;
}

/** A mushroom taller than a Pokemon, and its two young ones. */
function giantMushroom(): VoxelModel {
  const model = new VoxelModel();
  const grow = (x: number, y: number, height: number, cap: number): void => {
    limb(model, [x, y, 0], [x, y, height], cap * 0.38, cap * 0.28, SILK[1]);
    for (let z = 0; z < cap * 0.75; z++) {
      const reach = cap * Math.sqrt(1 - (z / (cap * 0.78)) ** 2);
      blob(model, [x, y, height + z + 0.5], [reach, reach, 0.7], MATTER);
    }
    blob(model, [x, y, height - 0.5], [cap * 0.86, cap * 0.86, 0.7], SILK[0]);
  };
  grow(0, 1, 25, 11.5);
  grow(-7, -7, 9, 4.6);
  grow(8, 6, 6, 3.8);
  shade(model, MATTER, RUST, { rough: 0, light: 0.72, shade: 0.05 });
  // Pale warts, in a ring and one on top.
  const isCap = new Set<VoxelColor>(RUST);
  const warts = [0, 1, 2, 3, 4, 5].map((slot) => (slot * Math.PI) / 3 + 0.3);
  model.paint((x, y, z) => {
    if (!isCap.has(model.colorAt(x, y, z) ?? DARK) || z < 25) {
      return null;
    }
    const isTop = Math.hypot(x + 0.5 + 1, y - 0.5) < 2.6 && z > 30;
    const isWart = warts.some(
      (turn) =>
        Math.hypot(x + 0.5 - Math.cos(turn) * 8.4, y - 0.5 - Math.sin(turn) * 8.4, z - 29.5) < 2.2,
    );
    return isTop || isWart ? SILK[2] : null;
  });
  // A ring of skin left around the stem.
  blob(model, [0, 1, 17], [5, 5, 0.9], SILK[2]);
  return model;
}

/** A great cocoon hung from a bent branch, two belts of thread around it. */
function cocoon(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 3; z < 29; z++) {
    // A spindle: fat above the middle, drawn out at both ends.
    const along = (z - 3) / 26;
    const reach = 8.2 * Math.sin(Math.PI * along ** 0.85) ** 0.75;
    blob(model, [0, -2, z + 0.5], [Math.max(1, reach), Math.max(1, reach), 0.6], MATTER);
  }
  shade(model, MATTER, COCOON, { rough: 0, light: 0.45, shade: -0.2 });
  const isSilk = new Set<VoxelColor>(COCOON);
  model.paint((x, y, z) => {
    if (!isSilk.has(model.colorAt(x, y, z) ?? DARK)) {
      return null;
    }
    const wound = (((z * 2 + x - y) % 11) + 11) % 11;
    return z === 11 || z === 12 || z === 20 || z === 21 ? WAX : wound < 2 ? SILK[2] : null;
  });
  limb(model, [0, 8, 0], [1, 9, 22], 2.4, 2, BARK[1]);
  limb(model, [1, 9, 22], [0, 5, 34], 2, 1.6, BARK[1]);
  limb(model, [0, 5, 34], [0, -3, 35], 1.6, 1.2, BARK[2]);
  limb(model, [0, 6, 32], [6, 8, 37], 1.2, 0.8, BARK[1]);
  blob(model, [7, 8, 37], [3, 2.2, 1.4], OLIVE[2]);
  limb(model, [0, -2, 28], [0, -2, 34], 0.8, 0.8, SILK[2]);
  for (const [x, y] of [
    [-6, 9],
    [6, 10],
    [0, 3],
  ] as const) {
    limb(model, [0, 8, 4], [x, y, 0.5], 1.8, 1, BARK[0]);
  }
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `arene-insecte-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
});

const FALLEN = own("tronc", "Tronc creux", 1, hollowLog, [LOG, 1]);

export const sheet: MapSheet = {
  id: "arene-insecte",
  isShipped: true,
  name: "Arène Insecte",
  region: "Lieux communs",
  place: "Les Arènes de type Insecte de toutes les régions.",
  intent:
    "Un sous-bois sous un toit d'ambre, semé de souches, de troncs creux et de cocons. Aucune ligne droite n'y est longue : on avance d'abri en abri par des passages d'une case, et deux petites buttes, de côté, laissent voir par-dessus les souches.",
  cast: [
    ["pikachu", 6, 4, 0, "south"],
    ["scyther", 7, 6, 0, "south"],
    ["bulbasaur", 11, 6, 0, "south"],
    ["heracross", 6, 10, 1, "north"],
    ["butterfree", 8, 8, 1, "north"],
    ["pinsir", 2, 9, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "packed-dirt", halves: 2 }),
    // P: the trodden earth. G: the litter of leaves, on the mounds and along the edges.
    grounds: [
      "PPPPPPPPPPPPPP",
      "GPPPPPPPPPPPPG",
      "GGPPPPPPPPPPGG",
      "GGGPPPPPPPPGGG",
      "GGPPPPPPPPGGGG",
      "GPPPGPPPPPGGGG",
      "PPPPPPPPPPGGGG",
      "PPPPPPPPPGGGGP",
      "PGGGGPPPPPPPPP",
      "GGGGPPPPPPPPPP",
      "GGGGPPPPPGPPPG",
      "GGGGPPPPPPPPGG",
      "GGGPPPPPPPPGGG",
      "GGPPPPPPPPPPGG",
      "GPPPPPPPPPPPPG",
      "PPPPPPPPPPPPPP",
    ],
    heights: [
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222223332",
      "22222222223443",
      "22222222223332",
      "23332222222222",
      "34432222222222",
      "23332222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
    ],
    objects: [
      "..............",
      "m............m",
      "..............",
      "..s...t....c..",
      ".c..m......s..",
      "....s...m.....",
      ".t....c...s...",
      ".....s...m..h.",
      ".h..m...s.....",
      "...s...c..t...",
      ".....m...s....",
      "..s......m..c.",
      "..c..t.....s..",
      "..............",
      "m............m",
      "..............",
    ],
    legend: {
      t: { prop: FALLEN },
      s: { prop: own("souche", "Souche", 0.5, stump) },
      m: { prop: own("champignon", "Champignon géant", 1.5, giantMushroom) },
      c: { prop: own("cocon", "Grand cocon", 1.5, cocoon) },
      h: { prop: kit("arene-insecte") },
    },
    walls: roomWalls("arene-insecte", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 11)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 23)],
      "y-max": ["rayon", "Grand rayon de cire", combWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
