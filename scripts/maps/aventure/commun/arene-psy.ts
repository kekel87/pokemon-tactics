import { type Vector, type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 66;
const PLUM = "#43335f";
const VIOLET = "#6d5299";
const LILAC = "#a68cc9";
const MAUVE = "#dccbe0";
const PEARL = "#f5eaf1";
const ROSE = "#eba9c4";
const ROSE_LIGHT = "#f9d3df";
const GOLD = "#ecc98a";
const STONE: Ramp = ["#8d7fa3", "#b9aac8", "#e6dbea"];
const AMETHYST: Ramp = ["#6a45a8", "#9b70d6", "#dcbcf7"];
const QUARTZ: Ramp = ["#b9588f", "#e58fb9", "#ffd6e6"];
const NIGHT: Ramp = ["#2c2450", "#40346f", "#5b4a92"];
const CAP: readonly VoxelColor[] = [PLUM, VIOLET, VIOLET, LILAC];
/** The tiles: two warm greys close to one another, on which the blue and the red of the game read. */
const TILE = ["#cabfc9", "#bbafbf"] as const;
const JOINT = "#9d8d9e";

/** Night as the windows show it: three bands, and a few stars. */
function night(a: number, b: number, height: number): VoxelColor {
  const isStar = (a * 7 + b * 13) % 61 === 0 && grain(a, b, 3) > 0.35;
  const share = (b + Math.sin(a * 0.16) * 2) / height;
  return isStar ? PEARL : share < 0.3 ? "#a873a8" : share < 0.6 ? NIGHT[2] : NIGHT[1];
}

/** True inside a round-headed bay, `a` counted from its middle. */
const isInArch = (a: number, b: number, half: number, top: number): boolean =>
  b < top - half ? Math.abs(a) < half : Math.hypot(a, b - (top - half)) < half;

/** Blind arches side by side on a plum wainscot. */
function arcade(a: number, b: number): VoxelColor {
  const beat = ((a % 48) + 48) % 48;
  if (b < 15) {
    return b > 12 ? LILAC : b < 2 ? PLUM : beat % 24 === 0 ? PLUM : VIOLET;
  }
  if (isInArch(beat - 23.5, b, 17, 54)) {
    return b < 17 ? LILAC : isInArch(beat - 23.5, b, 15.5, 52.5) ? MAUVE : STONE[1];
  }
  return b > 57 && b < 60 ? ROSE : PEARL;
}

const STAND: StandLook = {
  // Two waves that cross all along the parapet.
  parapet: (a, b) => {
    const wave = Math.sin((a * 2 * Math.PI) / 48) * 3;
    const isWave = Math.abs(b - 7 - wave) < 1 || Math.abs(b - 7 + wave) < 1;
    return b > 12 ? LILAC : b < 2 ? PLUM : isWave ? ROSE : VIOLET;
  },
  step: [STONE[0], STONE[1]],
  seat: ["#8a5f9f", PLUM],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: arcade },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: arcade });

/** An open eye on a plum disc. */
function eyeSign(sheet: WallSheet, u: number, z: number, radius: number, out: number): void {
  sheet.rect(
    u - radius,
    z - radius,
    radius * 2,
    radius * 2,
    (a, b) => {
      const [x, y] = [a - radius + 0.5, b - radius + 0.5];
      const far = Math.hypot(x, y);
      if (far > radius) {
        return null;
      }
      if (far > radius - 1.5) {
        return GOLD;
      }
      const isOpen = Math.abs(y) < radius * 0.46 * (1 - (x / (radius * 0.8)) ** 2);
      return isOpen ? (far < radius * 0.17 ? PLUM : far < radius * 0.38 ? ROSE : PEARL) : PLUM;
    },
    out,
  );
}

/** A round window on the night, in a ring of stone. */
function roundWindow(sheet: WallSheet, u: number, z: number, radius: number): void {
  const size = radius + 3;
  sheet.rect(
    u - size,
    z - size,
    size * 2,
    size * 2,
    (a, b) => {
      const [x, y] = [a - size + 0.5, b - size + 0.5];
      const far = Math.hypot(x, y);
      if (far > size) {
        return null;
      }
      const isBar = Math.abs(x) < 1 || Math.abs(y) < 1;
      return far > radius ? VIOLET : isBar ? LILAC : night(a, b, size * 2);
    },
    2,
  );
}

/** A hanging without a mark: a moon, more or less full. */
function moonBanner(sheet: WallSheet, u: number, phase: number): void {
  sheet.rect(
    u,
    17,
    20,
    38,
    (a, b) => {
      if (b < 7 && Math.abs(a - 9.5) > b * 1.5) {
        return null;
      }
      const [x, y] = [a - 9.5, b - 23];
      const isMoon = Math.hypot(x, y) < 6.5 && Math.hypot(x - phase, y) >= 6.5;
      return isMoon ? ROSE_LIGHT : a < 2 || a > 17 ? GOLD : NIGHT[1];
    },
    2,
  );
  sheet.rect(u - 1, 54, 22, 3, GOLD, 4);
}

/** The way in: a round-headed door under an eye. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-34, 0, 68, 60, (a, b) => (isInArch(a - 33.5, b, 34, 60) ? PLUM : null), 3);
  sheet.rect(-31, 0, 62, 57, (a, b) => (isInArch(a - 30.5, b, 31, 57) ? LILAC : null), 4);
  sheet.rect(
    -27,
    0,
    54,
    53,
    (a, b) => {
      if (!isInArch(a - 26.5, b, 27, 53)) {
        return null;
      }
      const isRail = Math.abs(a - 26.5) < 2 || b < 3 || !isInArch(a - 26.5, b, 25, 51);
      return isRail ? VIOLET : ((a % 27) + 53 - b) % 24 > 18 ? ROSE_LIGHT : "#c9a3cf";
    },
    4,
  );
  eyeSign(sheet, 0, 48, 11, 8);
  for (const u of [-134, -86, 85, 133]) {
    roundWindow(sheet, u, 36, 14);
  }
  return model;
}

/** Behind the champion: arches one inside the other, and a great pale moon at the far end. */
function moonWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  const steps = [PLUM, LILAC, VIOLET, ROSE, PLUM] as const;
  for (const [step, tone] of steps.entries()) {
    const [half, top] = [62 - step * 6, 59 - step * 3];
    // Each arch stands a little further back than the one around it.
    sheet.rect(
      -half,
      0,
      half * 2,
      top,
      (a, b) => {
        const shareOf = (wide: number, high: number): number =>
          ((a - half + 0.5) / wide) ** 2 + (b / high) ** 2;
        return shareOf(half, top) < 1 && shareOf(half - 6, top - 3) >= 1 ? tone : null;
      },
      6 - step,
    );
  }
  sheet.rect(
    -32,
    0,
    64,
    47,
    (a, b) => {
      const [x, y] = [a - 31.5, b - 25];
      if ((x / 32) ** 2 + (b / 47) ** 2 >= 1) {
        return null;
      }
      const far = Math.hypot(x, y);
      if (far < 15) {
        const isSea = Math.hypot((x + 5) / 1.4, y - 5) < 3.4 || Math.hypot(x - 5, y + 4) < 3;
        return isSea ? "#f0cfdc" : x + y * 0.5 > 9 ? "#f0cfdc" : "#fff6ee";
      }
      return far < 17.5 ? "#9a78bd" : far < 20 ? NIGHT[2] : night(a + 5, b, 90);
    },
    1,
  );
  sheet.rect(-62, 0, 124, 4, STONE[1], 6);
  for (const [u, phase] of [
    [-154, 4],
    [-122, 8],
    [-90, 40],
    [70, 40],
    [102, -8],
    [134, -4],
  ] as const) {
    moonBanner(sheet, u, phase);
  }
  for (const side of [-1, 1]) {
    crystal(model, [side * 56, -3, 4], [side * 60, -4, 32], 4.6, AMETHYST);
    crystal(model, [side * 48, -4, 4], [side * 46, -5, 20], 3.6, QUARTZ);
  }
  return model;
}

/** Where a colour stands on the floor: four tiles a cell, a joint on two sides of each cell. */
function tileAt(x: number, y: number): VoxelColor {
  const [u, v] = [((x % CELL) + CELL) % CELL, ((y % CELL) + CELL) % CELL];
  if (u === 0 || v === 0) {
    return JOINT;
  }
  return TILE[(u < 12 ? 0 : 1) ^ (v < 12 ? 0 : 1)] ?? TILE[0];
}

/** The tiles of one cell, or a pool of light painted on them for what stands there. */
function floorCell(radius = 0): VoxelModel {
  const model = new VoxelModel();
  for (let x = 0; x < CELL; x++) {
    for (let y = 0; y < CELL; y++) {
      const far = Math.hypot(x + 0.5 - CELL / 2, y + 0.5 - CELL / 2);
      const tone = far > radius ? tileAt(x, y) : far > radius - 1.8 ? "#e58fb4" : ROSE_LIGHT;
      model.set(x - CELL / 2, y - CELL / 2, 0, tone);
    }
  }
  return model;
}

const DAIS = 4;

/** The middle of the room: rings of light, a star of eight points where the minds meet. */
function greatHalo(): VoxelModel {
  const model = new VoxelModel();
  const half = (DAIS * CELL) / 2;
  for (let x = -half; x < half; x++) {
    for (let y = -half; y < half; y++) {
      const [u, v] = [x + 0.5, y + 0.5];
      const far = Math.hypot(u, v);
      const turn = ((Math.atan2(v, u) * 4) / Math.PI + 8.5) % 1;
      // The points narrow away from the middle.
      const isPoint = Math.abs(turn - 0.5) * far * 0.8 < (30 - far) * 0.32 && far < 30;
      const isRing = (far > 42 && far < 45) || (far > 32.5 && far < 34);
      const isCell = (x + half) % CELL === 0 || (y + half) % CELL === 0;
      const tone = isPoint
        ? far < 7
          ? "#fff6ee"
          : ROSE_LIGHT
        : isRing
          ? "#f3b9cf"
          : isCell
            ? "#8e74a6"
            : far < 42
              ? "#a98fbd"
              : tileAt(x + half, y + half);
      model.set(x, y, 0, tone);
    }
  }
  return model;
}

/** A crystal of six sides with a cut point. */
function crystal(model: VoxelModel, foot: Vector, tip: Vector, radius: number, ramp: Ramp): void {
  const height = tip[2] - foot[2];
  for (let z = 0; z < height; z++) {
    const along = z / height;
    const reach = along < 0.7 ? radius * (0.82 + along * 0.26) : radius * ((1 - along) / 0.3);
    const [cx, cy] = [foot[0] + (tip[0] - foot[0]) * along, foot[1] + (tip[1] - foot[1]) * along];
    for (let u = Math.floor(-reach); u <= reach; u++) {
      for (let v = Math.floor(-reach); v <= reach; v++) {
        if (Math.abs(u) + Math.abs(v) * 0.5 > reach || Math.abs(v) > reach * 0.9) {
          continue;
        }
        const tone = along > 0.7 && u + v < 0 ? 2 : u < -reach * 0.3 ? 2 : u > reach * 0.3 ? 0 : 1;
        model.set(Math.round(cx + u), Math.round(cy + v), foot[2] + z, ramp[tone]);
      }
    }
  }
}

/** A round step of stone, its edge in the light. */
function plinth(model: VoxelModel, radius: number, from: number, to: number): void {
  for (let z = from; z <= to; z++) {
    blob(model, [0, 0, z + 0.5], [radius, radius, 0.6], z === to ? STONE[2] : STONE[1]);
  }
}

/** Tall crystals grown together: the corners of the middle room. */
function tallCrystals(): VoxelModel {
  const model = new VoxelModel();
  plinth(model, 11, 0, 2);
  crystal(model, [1, 2, 3], [0, 3, 42], 6, AMETHYST);
  crystal(model, [-6, -3, 3], [-9, -5, 27], 4.2, QUARTZ);
  crystal(model, [6, -3, 3], [8, -6, 21], 3.8, AMETHYST);
  crystal(model, [0, -6, 3], [0, -9, 14], 3, QUARTZ);
  return model;
}

/** A few low crystals: one leans on them or shoots over. */
function lowCrystals(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, tipX, tipY, height, radius, ramp] of [
    [-1, 2, -2, 4, 15, 4.6, QUARTZ],
    [-6, -3, -9, -5, 11, 3.6, AMETHYST],
    [5, -2, 8, -4, 12, 3.8, AMETHYST],
    [0, -6, 0, -9, 7, 3, QUARTZ],
    [6, 5, 9, 7, 7, 2.8, QUARTZ],
  ] as const) {
    crystal(model, [x, y, 1], [tipX, tipY, height], radius, ramp);
  }
  return model;
}

/** A ball of glass, lit from the upper left, a mist in two tones inside. */
function glassBall(model: VoxelModel, centre: Vector, radius: number, ramp: Ramp): void {
  blob(model, centre, [radius, radius, radius], ramp[1]);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) !== ramp[1]) {
      return null;
    }
    const [u, v, w] = [x + 0.5 - centre[0], y + 0.5 - centre[1], z + 0.5 - centre[2]];
    if (Math.hypot(u + radius * 0.5, v + radius * 0.5, w - radius * 0.6) < radius * 0.34) {
      return "#ffffff";
    }
    const mist = w / radius + Math.sin(Math.atan2(v, u) * 2 + 1) * 0.22;
    return mist > 0.45 ? ramp[2] : mist < -0.25 ? ramp[0] : ramp[1];
  });
}

/** A great glass ball on a stone foot. */
function orb(): VoxelModel {
  const model = new VoxelModel();
  plinth(model, 8.5, 0, 2);
  plinth(model, 5, 3, 8);
  plinth(model, 7, 9, 10);
  blob(model, [0, 0, 11.5], [5.6, 5.6, 1], GOLD);
  glassBall(model, [0, 0, 20], 9, AMETHYST);
  return model;
}

/** A slender pillar with a pink ball on its head, in the corners of the room. */
function lampPost(): VoxelModel {
  const model = new VoxelModel();
  plinth(model, 7.5, 0, 3);
  for (let z = 4; z < 30; z++) {
    const reach = 3 + ((z - 17) / 13) ** 2 * 1.4;
    blob(model, [0, 0, z + 0.5], [reach, reach, 0.6], z % 13 === 4 ? GOLD : VIOLET);
  }
  plinth(model, 6, 30, 31);
  glassBall(model, [0, 0, 37], 6, QUARTZ);
  return model;
}

/** Two leaves of a folding screen: cells in a row make one long zigzag. */
function foldingScreen(): VoxelModel {
  const model = new VoxelModel();
  const high = 27;
  for (let x = -12; x < 12; x++) {
    const leaf = x < 0 ? x + 12 : 11 - x;
    const y = -4 + Math.round((leaf * 8) / 11);
    const isPost = leaf === 0 || leaf === 11;
    for (let z = isPost ? 0 : 2; z < high; z++) {
      const isFrame = isPost || z < 4 || z > high - 3;
      // A moon on one leaf, and hills of mist running from one to the other.
      const isMoon = x < 0 && Math.hypot(x + 6, z - 18) < 3.6;
      const mist = 9 + Math.sin(((x + 12) * Math.PI) / 12) * 2.5;
      const paper = isMoon ? "#fff6ee" : z < mist ? LILAC : z < mist + 4 ? ROSE : ROSE_LIGHT;
      model.box([x, y - 1, z], [x, y, z], isFrame ? VIOLET : paper);
    }
    if (isPost) {
      model.box([x, y - 2, 0], [x, y + 1, 1], GOLD);
    }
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
  id: `arene-psy-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const SCREEN = own("paravent", "Paravent", 1, foldingScreen);

const FLOOR = own("dallage", "Dallage mauve", 0, () => floorCell());
const LIT_FLOOR = own("dallage-halo", "Dallage au halo", 0, () => floorCell(12));
const isDais = (x: number, y: number): boolean => x > 4 && x < 9 && y > 5 && y < 10;

const OBJECTS = [
  "..............",
  "c............c",
  "..............",
  "...o.....s..l.",
  ".........s....",
  "..hhkhh..k....",
  ".........s.o..",
  ".l.......s....",
  "....s.......l.",
  "..o.sa........",
  "....k..hhkhh..",
  "....s.........",
  ".l..s.....o...",
  "..............",
  "c............c",
  "..............",
];

export const sheet: MapSheet = {
  id: "arene-psy",
  isShipped: true,
  name: "Arène Psy",
  region: "Lieux communs",
  place: "Les Arènes de type Psy de toutes les régions.",
  intent:
    "Une salle calme et étrange, où des paravents tournent en moulin autour d'un grand halo. Ils coupent presque toutes les lignes de vue : on choisit une des quatre ouvertures sans savoir qui attend derrière, ou on prend le halo, un peu surélevé, d'où tout le monde vous voit venir.",
  cast: [
    ["pikachu", 7, 3, 0, "south"],
    ["espeon", 6, 7, 0, "south"],
    ["bulbasaur", 11, 5, 0, "south"],
    ["alakazam", 7, 11, 1, "north"],
    ["slowbro", 2, 8, 1, "north"],
    ["gardevoir", 8, 9, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "slab", halves: 2 }),
    // The tiles hide the ground, but for the sides of the middle step.
    grounds: halfTurn(Array.from({ length: 8 }, () => "V".repeat(WIDTH))),
    heights: halfTurn([
      ...Array.from({ length: 6 }, () => "2".repeat(WIDTH)),
      "22222333322222",
      "22222333322222",
    ]),
    objects: OBJECTS,
    legend: {
      a: { prop: own("halo", "Grand halo", 0, greatHalo, [DAIS, DAIS]) },
      h: { prop: SCREEN },
      s: { prop: SCREEN, turns: 1 },
      k: { prop: own("cristaux", "Grands cristaux", 1.5, tallCrystals) },
      l: { prop: own("cristaux-bas", "Cristaux bas", 0.5, lowCrystals) },
      o: { prop: own("sphere", "Sphère de verre", 1, orb) },
      c: { prop: own("lampe", "Lampe ronde", 1.5, lampPost) },
    },
    // Laid as scenery: the objects stand on these tiles, and the game paints its colours over them.
    scenery: rectangle(0, 0, WIDTH, HEIGHT)
      .filter(({ x, y }) => !isDais(x, y))
      .map(({ x, y }) => ({
        x,
        y,
        prop: "col".includes(OBJECTS[y]?.[x] ?? "") ? LIT_FLOOR : FLOOR,
      })),
    walls: roomWalls("arene-psy", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 4)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 17)],
      "y-max": ["lune", "Arches de la lune", moonWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
