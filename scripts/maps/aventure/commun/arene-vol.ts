import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
/** Higher than in the other Gyms: the perches climb up to the windows. */
const WALL_HEIGHT = 92;
const WHITE = "#f7f4ea";
const WHITE_SHADE = "#d3d9dc";
const BLUE = "#4a82bd";
const BLUE_DARK = "#305c8f";
const BLUE_LIGHT = "#86b6dd";
const SKY = ["#7fbfe6", "#a6d6ef", "#cdeaf6"] as const;
const CLOUD = ["#ffffff", "#dfeef6"] as const;
const CORAL = "#e4705a";
const YELLOW = "#f3c75d";
const WOOD: Ramp = ["#6b4c36", "#94704d", "#bf9a6b"];
const STRAW: Ramp = ["#a9813f", "#d3ab58", "#efd386"];
const ROPE = "#e6d8b2";
const CAP: readonly VoxelColor[] = [BLUE_DARK, BLUE, BLUE, WHITE];

/** The sky behind every pane, the same from one window to the next: clouds flat underneath. */
function sky(a: number, b: number): VoxelColor {
  for (let layer = 0; layer < 2; layer++) {
    const pace = layer === 0 ? 74 : 58;
    const slot = Math.floor(a / pace);
    const middle = (slot + 0.5) * pace + (grain(slot, layer, 2) - 0.5) * 18;
    const foot = layer === 0 ? 30 + grain(slot, 1, 5) * 10 : 58 + grain(slot, 2, 5) * 12;
    const up = b - foot;
    const isCloud = [
      [0, 8, 9],
      [-12, 5, 6],
      [12, 4, 7],
      [-20, 1, 4],
      [21, 1, 4],
    ].some(
      ([x = 0, y = 0, size = 0]) => up >= 0 && Math.hypot((a - middle - x) * 0.9, up - y) < size,
    );
    if (isCloud) {
      return up < 3 ? CLOUD[1] : CLOUD[0];
    }
  }
  return b < 34 ? SKY[2] : b < 58 ? SKY[1] : SKY[0];
}

/** Tall windows from the wainscot to the roof, one a bay, between white posts. */
function hall(a: number, b: number): VoxelColor {
  const beat = ((a % 48) + 48) % 48;
  if (b < 16) {
    return b > 13 ? WHITE : b < 2 ? BLUE_DARK : beat % 12 === 0 ? BLUE_DARK : BLUE;
  }
  if (b > 82) {
    return b === 83 ? WHITE_SHADE : WHITE;
  }
  if (beat < 8) {
    return beat === 7 || beat === 0 ? WHITE_SHADE : WHITE;
  }
  // Each window ends in a round head.
  const x = beat - 27.5;
  const isGlass = b < 62 || Math.hypot(x, b - 62) < 19;
  if (!isGlass) {
    return Math.hypot(x, b - 62) < 20.5 ? WHITE_SHADE : WHITE;
  }
  return Math.abs(x) < 1 || b === 46 || b === 62 ? WHITE : sky(a, b);
}

const STAND: StandLook = {
  // Chevrons that fly from one end to the other.
  parapet: (a, b) => {
    const wing = (((a + Math.abs(b - 7) * 1.6) % 24) + 24) % 24;
    return b > 12 ? WHITE : b < 2 ? BLUE_DARK : b > 2 && b < 12 && wing < 5 ? WHITE : BLUE;
  },
  step: [WHITE_SHADE, WHITE],
  seat: [BLUE_LIGHT, BLUE],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: hall },
};

/** Little flags on a string, between two points of a wall. */
function garland(model: VoxelModel, from: number, to: number, z: number, out: number): void {
  const tones = [CORAL, WHITE, YELLOW, BLUE_LIGHT];
  const spanOf = (x: number): number => (x - from) / (to - from);
  const dropOf = (x: number): number => Math.round(4 * 9 * spanOf(x) * (1 - spanOf(x)));
  for (let x = from; x <= to; x++) {
    model.set(x, -out, z - dropOf(x), ROPE);
  }
  for (let slot = 0, x = from + 5; x < to - 10; slot++, x += 13) {
    const top = z - dropOf(x + 4) - 1;
    for (let row = 0; row < 9; row++) {
      const inset = Math.floor(row / 2);
      model.box(
        [x + inset, -out, top - row],
        [x + 8 - inset, -out, top - row],
        tones[slot % tones.length] ?? WHITE,
      );
    }
  }
}

function standWall(seed: number): VoxelModel {
  const model = stand(HEIGHT, STAND, seed);
  for (let bay = -4; bay < 4; bay++) {
    garland(model, bay * 48 + 3, bay * 48 + 51, 86, -38);
  }
  return model;
}

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: hall });

/** A white bird on a blue disc. */
function birdSign(sheet: WallSheet, u: number, z: number, radius: number, out: number): void {
  sheet.rect(
    u - radius,
    z - radius,
    radius * 2,
    radius * 2,
    (a, b) => {
      const [x, y] = [Math.abs(a - radius + 0.5), b - radius + 0.5];
      const far = Math.hypot(x, y);
      if (far > radius) {
        return null;
      }
      if (far > radius - 1.6) {
        return WHITE;
      }
      // A gull seen from the front: two bent wings that thin out, a body between them.
      const unit = radius / 12;
      const along = x / (9.5 * unit);
      const middle = (5 * Math.sin(Math.min(1, along) * 2.5) - 1.5) * unit;
      const isWing = along < 1 && Math.abs(y - middle) < (2.6 - along * 1.9) * unit;
      const isBody = Math.hypot(x / 1.6, y + 1.6 * unit) < 2.4 * unit;
      return isWing || isBody ? WHITE : BLUE;
    },
    out,
  );
}

/** A kite held against the wall, its tail of bows falling in a wave. */
function kite(
  sheet: WallSheet,
  u: number,
  z: number,
  [one, two]: readonly [VoxelColor, VoxelColor],
): void {
  sheet.rect(
    u - 12,
    z - 18,
    24,
    32,
    (a, b) => {
      const [x, y] = [a - 11.5, b - 18];
      const half = y > 0 ? 11.5 * (1 - y / 14) : 11.5 * (1 + y / 18);
      if (Math.abs(x) > half) {
        return null;
      }
      return Math.abs(x) < 1 || Math.abs(y) < 1 ? WOOD[0] : x < 0 === y < 0 ? one : two;
    },
    5,
  );
  for (let step = 0; step < 24; step++) {
    const x = u + Math.round(Math.sin(step * 0.42) * 3);
    sheet.rect(x, z - 19 - step, 1, 1, ROPE, 5);
    if (step % 8 === 5) {
      sheet.rect(
        x - 3,
        z - 20 - step,
        7,
        3,
        (a, b) => (Math.abs(a - 3) >= Math.abs(b - 1) ? one : null),
        5,
      );
    }
  }
}

/** The way in: glass doors as tall as the windows, a bird over them. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-36, 0, 72, 64, BLUE_DARK, 3);
  sheet.rect(-33, 0, 66, 61, WHITE, 4);
  sheet.rect(
    -28,
    0,
    56,
    56,
    (a, b) => {
      const isRail = a < 2 || a > 53 || Math.abs(a - 27.5) < 2 || b > 53 || b === 20;
      const isHandle = Math.abs(a - 27.5) < 5 && Math.abs(a - 27.5) > 3 && b > 23 && b < 33;
      return isRail
        ? BLUE
        : isHandle
          ? YELLOW
          : ((a % 28) + 60 - b) % 27 > 21
            ? WHITE
            : sky(a, b + 8);
    },
    4,
  );
  birdSign(sheet, 0, 65, 15, 8);
  for (const [u, z, tones] of [
    [-132, 56, [CORAL, YELLOW]],
    [-84, 64, [BLUE, WHITE]],
    [84, 64, [YELLOW, CORAL]],
    [132, 56, [WHITE, BLUE]],
  ] as const) {
    kite(sheet, u, z, tones);
  }
  return model;
}

/** Behind the champion: a great round opening on the sky, the sun in it, a balcony before it. */
function skyWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(
    -62,
    0,
    124,
    84,
    (a, b) => {
      const [x, y] = [a - 61.5, b - 24];
      const far = b < 24 ? Math.abs(x) : Math.hypot(x, y);
      if (far > 60) {
        return null;
      }
      if (far > 55) {
        return far > 58 ? BLUE : WHITE;
      }
      const sun = Math.hypot(x - 20, b - 58);
      if (sun < 10) {
        return "#fff3c4";
      }
      // Birds, far away: two strokes each.
      const isBird = [
        [-26, 62],
        [-14, 68],
        [-32, 71],
      ].some(([u = 0, v = 0]) => {
        const away = Math.abs(x - u);
        return away < 5 && Math.abs(b - v - 2 + Math.abs(away - 2.5)) < 0.9;
      });
      const shade = sky(a + 12, b);
      return isBird ? BLUE_DARK : sun < 13 && shade !== CLOUD[0] ? "#e9f3e2" : shade;
    },
    3,
  );
  sheet.rect(-66, 0, 132, 6, (_, b) => (b > 3 ? WHITE : WHITE_SHADE), 9);
  for (let u = -62; u < 62; u += 10) {
    sheet.rect(u, 6, 3, 11, (_, b) => (b % 10 < 1 ? BLUE_LIGHT : WHITE), 8);
  }
  sheet.rect(-66, 17, 132, 3, BLUE, 9);
  for (const side of [-1, 1]) {
    for (const [away, tone] of [
      [80, CORAL],
      [106, BLUE],
      [132, YELLOW],
    ] as const) {
      streamer(sheet, side * away - 9, tone);
    }
  }
  return model;
}

/** A long banner in two colours, split at the foot. No mark on it. */
function streamer(sheet: WallSheet, u: number, tone: VoxelColor): void {
  sheet.rect(
    u,
    24,
    18,
    54,
    (a, b) => {
      if (b < 9 && Math.abs(a - 8.5) < 9 - b) {
        return null;
      }
      const fold = ((b + Math.abs(a - 8.5)) | 0) % 18;
      return a < 2 || a > 15 ? WHITE : fold < 5 ? WHITE : tone;
    },
    2,
  );
  sheet.rect(u - 2, 77, 22, 3, WOOD[1], 4);
}

/** Twigs laid round and round, two eggs in the down. */
function nest(): VoxelModel {
  const model = new VoxelModel();
  for (let twig = 0; twig < 46; twig++) {
    const angle = twig * 2.39996;
    const layer = twig / 46;
    const reach = 7.6 + layer * 2.2;
    const z = 1 + layer * 8;
    const [u, v] = [Math.cos(angle), Math.sin(angle)];
    const turn = angle + Math.PI / 2 + (grain(twig, 1, 2) - 0.5) * 0.7;
    const [du, dv] = [Math.cos(turn) * 5, Math.sin(turn) * 5];
    limb(
      model,
      [u * reach - du, v * reach - dv, z],
      [u * reach + du, v * reach + dv, z + grain(twig, 2, 2) * 2],
      1.1,
      0.8,
      STRAW[twig % 3] ?? STRAW[1],
    );
  }
  blob(model, [0, 0, 2], [8, 8, 3], STRAW[0]);
  blob(model, [0, 0, 4], [6.5, 6.5, 2], "#efe6cf");
  for (const [x, y, spot] of [
    [-2.6, -1, BLUE_LIGHT],
    [2.8, 1.4, WHITE],
  ] as const) {
    blob(model, [x, y, 8], [3, 3, 4], spot);
    blob(model, [x - 1, y - 1, 10], [1.2, 1.2, 1.2], "#ffffff");
  }
  return model;
}

/** A little house on a post, a blue roof over its round door. */
function birdhouse(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [7, 7, 2.4], WHITE_SHADE, 3);
  limb(model, [0, 0, 2], [0, 0, 20], 2.2, 2, WOOD[1]);
  model.box([-8, -8, 18], [7, 7, 19], WOOD[0]);
  model.box([-6, -6, 20], [5, 5, 31], WHITE);
  for (let step = 0; step < 9; step++) {
    const half = 9 - step;
    const tone = step === 8 ? BLUE_LIGHT : step % 3 === 0 ? BLUE_DARK : BLUE;
    model.box([-half, -8, 30 + step], [half - 1, 7, 30 + step], tone);
    if (step > 0 && half > 2) {
      // The gable, white under the two slopes.
      for (const y of [-7, 6]) {
        model.box([2 - half, y, 30 + step - 1], [half - 3, y, 30 + step - 1], WHITE);
      }
    }
  }
  for (const [y, out] of [
    [-6, -1],
    [5, 1],
  ] as const) {
    for (let x = -4; x < 4; x++) {
      for (let z = 22; z < 30; z++) {
        if (Math.hypot(x + 0.5, z + 0.5 - 26.5) < 3) {
          model.set(x, y, z, "#3a3f55");
        }
      }
    }
    limb(model, [0, y, 21], [0, y + out * 4, 21], 0.9, 0.9, CORAL);
  }
  return model;
}

/** A bale of straw held by two cords: one leans on it or shoots over. */
function bale(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -11; x < 11; x++) {
    for (let y = -7; y < 7; y++) {
      for (let z = 0; z < 12; z++) {
        const edges = [x === -11 || x === 10, y === -7 || y === 6, z === 11].filter(Boolean).length;
        if (edges > 1 && grain(x >> 1, y >> 1, z >> 1) > 0.6) {
          continue;
        }
        const tuft = grain(x >> 2, z >> 1, y >> 2);
        const isCord = Math.abs(Math.abs(x + 0.5) - 5.5) < 1;
        model.set(
          x,
          y,
          z,
          isCord ? CORAL : tuft < 0.2 ? STRAW[0] : tuft > 0.65 ? STRAW[2] : STRAW[1],
        );
      }
    }
  }
  return model;
}

/** A tall pole and a flag full of wind, in two colours. */
function flagPole(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [6, 6, 2.6], WHITE_SHADE, 3);
  limb(model, [0, 0, 2], [0, 0, 50], 1.4, 1.2, WHITE);
  blob(model, [0, 0, 51], [2, 2, 2], YELLOW);
  for (let x = 1; x < 20; x++) {
    const y = Math.round(Math.sin(x * 0.5) * 1.6);
    for (let z = 32; z < 48; z++) {
      // Cut like the tail of a swallow.
      if (x > 13 && Math.abs(z - 39.5) < (x - 13) * 0.9) {
        continue;
      }
      model.box([x, y, z], [x, y + 1, z], Math.abs(z - 39.5) > 6 || x < 3 ? WHITE : YELLOW);
    }
  }
  return model;
}

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `arene-vol-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const FLOOR = 2;
const HEIGHTS = halfTurn([
  "22222222222222",
  "22222222222222",
  "22222222222222",
  "22222222223452",
  "22222222226662",
  "24432222226662",
  "24422233225222",
  "22222444455222",
]);
const heightAt = (x: number, y: number): number => Number(HEIGHTS[y]?.[x] ?? FLOOR);

/**
 * Pale boards, and a blue nosing on each side from which one goes down: the steps read from afar.
 * `sides`: the back, the right, the front and the left of the cell, as the map is drawn.
 */
function deck(sides: readonly boolean[]): VoxelModel {
  const model = new VoxelModel();
  for (let x = 0; x < CELL; x++) {
    for (let y = 0; y < CELL; y++) {
      const isNosing = [y, CELL - 1 - x, CELL - 1 - y, x].some((far, at) => sides[at] && far < 3);
      const board = Math.floor(y / 6);
      const isJoint = y % 6 === 5 || x === (board % 2 === 0 ? 7 : 17);
      const tone = isNosing ? BLUE : isJoint ? "#b39d78" : board % 2 === 0 ? "#dccba4" : "#d3c098";
      model.set(x - CELL / 2, CELL / 2 - 1 - y, 0, tone);
    }
  }
  return model;
}

const DECKS = new Map<string, Prop>();

/** The deck of a cell above the floor, one model for all the cells that go down on the same sides. */
function deckAt(x: number, y: number): Prop {
  const sides = [
    heightAt(x, y - 1),
    heightAt(x + 1, y),
    heightAt(x, y + 1),
    heightAt(x - 1, y),
  ].map((next) => next < heightAt(x, y));
  const key = sides.map(Number).join("");
  const known = DECKS.get(key) ?? own(`plancher-${key}`, "Plancher", 0, () => deck(sides));
  DECKS.set(key, known);
  return known;
}

export const sheet: MapSheet = {
  id: "arene-vol",
  isShipped: true,
  name: "Arène Vol",
  region: "Lieux communs",
  place: "Les Arènes de type Vol de toutes les régions.",
  intent:
    "Une volière sous de grandes fenêtres, où tout se joue en hauteur. Deux grands perchoirs dominent la salle, reliés par une passerelle qui ploie au milieu : on y grimpe par l'escalier de son côté ou à découvert par le milieu, et il n'y a pas d'autre chemin pour en redescendre, à moins d'y être poussé.",
  cast: [
    ["pikachu", 7, 4, 0, "south"],
    ["pidgeot", 11, 4, 0, "south"],
    ["bulbasaur", 2, 5, 0, "south"],
    ["staraptor", 2, 11, 1, "north"],
    ["charizard", 7, 8, 1, "north"],
    ["skarmory", 8, 11, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "paving", halves: 2 }),
    // v: the floor. B: the perches, their stairs and the footbridge.
    grounds: halfTurn([
      "vvvvvvvvvvvvvv",
      "vvvvvvvvvvvvvv",
      "vvvvvvvvvvvvvv",
      "vvvvvvvvvvBBBv",
      "vvvvvvvvvvBBBv",
      "vBBBvvvvvvBBBv",
      "vBBvvvBBvvBvvv",
      "vvvvvBBBBBBvvv",
    ]),
    heights: HEIGHTS,
    objects: halfTurn([
      "..............",
      "w............w",
      "..............",
      "...f..........",
      "......b.......",
      "............n.",
      ".n......p.....",
      "..b.........p.",
    ]),
    legend: {
      w: { prop: kit("arene-vol") },
      f: { prop: own("drapeau", "Drapeau", 1.5, flagPole) },
      b: { prop: own("paille", "Botte de paille", 0.5, bale) },
      n: { prop: own("nid", "Grand nid", 0.5, nest) },
      p: { prop: own("nichoir", "Nichoir", 1.5, birdhouse) },
    },
    // Laid as scenery, so that what stands up there stands on the boards.
    scenery: rectangle(0, 0, WIDTH, HEIGHT)
      .filter(({ x, y }) => heightAt(x, y) > FLOOR)
      .map(({ x, y }) => ({ x, y, prop: deckAt(x, y) })),
    walls: roomWalls("arene-vol", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => standWall(13)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => standWall(27)],
      "y-max": ["ciel", "Grande baie sur le ciel", skyWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
