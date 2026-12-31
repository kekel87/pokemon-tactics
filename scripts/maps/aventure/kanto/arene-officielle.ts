import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, type Prop } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const IVORY = "#f3ead6";
const IVORY_SHADE = "#d8ccb4";
const INDIGO = "#3d4674";
const INDIGO_LIGHT = "#5b66a0";
const INDIGO_DARK = "#2a3054";
const GOLD = "#e3b04b";
const GOLD_LIGHT = "#fbe09a";
const GOLD_DARK = "#a87a32";
const CHALK = "#f1e6cf";
const INK = "#2b3040";
const DAYLIGHT = ["#a9d4ee", "#e4f5ff", "#7fb4d8"] as const;
const CAP: readonly VoxelColor[] = [INDIGO_DARK, GOLD, GOLD, GOLD_LIGHT];

/** Ivory panels between flat pilasters, over a dark plinth. */
function hall(a: number, b: number): VoxelColor {
  const beat = ((a % 48) + 48) % 48;
  const isPilaster = beat < 5 || beat > 42;
  if (b < 12) {
    return b > 10 ? GOLD_DARK : INDIGO_DARK;
  }
  if (b > 59) {
    return b === 60 ? GOLD : INDIGO;
  }
  if (isPilaster) {
    return beat === 4 || beat === 43 ? IVORY_SHADE : "#fffaf0";
  }
  const isFrame = beat === 9 || beat === 38 || b === 17 || b === 55;
  return isFrame && beat > 8 && beat < 39 && b > 16 && b < 56 ? IVORY_SHADE : IVORY;
}

const STAND: StandLook = {
  parapet: (a, b) => {
    const beat = ((a % 48) + 48) % 48;
    // A gold lozenge every two cells.
    const isMark = Math.abs(beat - 23.5) + Math.abs(b - 7) * 1.6 < 7;
    return b > 12 ? GOLD : b < 2 ? INDIGO_DARK : isMark ? GOLD_LIGHT : INDIGO;
  },
  step: [IVORY_SHADE, IVORY],
  seat: [INDIGO_LIGHT, INDIGO],
  wall: { height: 66, cap: CAP, paint: hall },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: 66, cap: CAP, paint: hall });

/** A long banner with a pointed foot, and the ball of the League on it. */
function banner(sheet: WallSheet, u: number, tone: VoxelColor): void {
  sheet.rect(
    u - 11,
    15,
    22,
    43,
    (a, b) => {
      const foot = 8 - Math.abs(a - 10.5) * 0.75;
      if (b < foot) {
        return null;
      }
      return a < 2 || a > 19 || b < foot + 2.5 ? GOLD : tone;
    },
    2,
  );
  sheet.rect(u - 13, 57, 26, 3, GOLD_LIGHT, 4);
  sheet.ball(u, 41, 7, tone === INDIGO ? "#d6504a" : INDIGO_LIGHT, 3);
}

/** A shelf of cups behind glass. */
function cups(sheet: WallSheet, u: number): void {
  sheet.rect(u - 23, 12, 46, 38, GOLD_DARK, 4);
  sheet.rect(u - 20, 15, 40, 32, (_, b) => (b === 15 || b === 16 ? GOLD_DARK : "#33405f"), 4);
  for (const [row, z] of [15, 32].entries()) {
    for (let cup = 0; cup < 3; cup++) {
      const tone = (cup + row) % 3 === 1 ? "#d5dbe4" : GOLD;
      const x = u - 17 + cup * 13;
      sheet.rect(
        x,
        z,
        9,
        12,
        (a, b) => {
          const half = b < 2 ? 3 : b < 5 ? 1 : b < 11 ? 1.5 + (b - 4) * 0.45 : 4.5;
          return Math.abs(a - 4) <= half ? (a < 4 ? GOLD_LIGHT : tone) : null;
        },
        5,
      );
    }
  }
}

/** The way in: glass doors under a round window, cups on both sides. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-33, 0, 66, 50, INDIGO, 3);
  sheet.rect(-35, 48, 70, 4, GOLD, 5);
  sheet.rect(
    -27,
    0,
    54,
    45,
    (a, b) => {
      const isRail = a < 2 || a > 51 || Math.abs(a - 26.5) < 2 || b > 42 || b < 3;
      return isRail ? GOLD_DARK : ((a % 27) + 45 - b) % 23 > 16 ? DAYLIGHT[1] : DAYLIGHT[0];
    },
    3,
  );
  sheet.ball(0, 50, 10, "#d6504a", 7);
  for (const side of [-1, 1]) {
    cups(sheet, side * 72);
    banner(sheet, side * 120, side < 0 ? INDIGO : "#a8433f");
  }
  return model;
}

/** Behind the champion: a great ball in a half circle of gold, four banners. */
function championWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(
    -56,
    4,
    112,
    57,
    (a, b) => {
      const far = Math.hypot(a - 55.5, b);
      if (far > 55) {
        return null;
      }
      const ray = Math.floor(((Math.atan2(b, a - 55.5) + 0.0001) * 14) / Math.PI);
      return far > 51 ? GOLD : ray % 2 === 0 ? INDIGO : INDIGO_LIGHT;
    },
    2,
  );
  sheet.ball(0, 30, 22, "#d6504a", 5);
  for (const u of [-132, -84, 84, 132]) {
    banner(sheet, u, Math.abs(u) > 100 ? "#a8433f" : INDIGO);
  }
  return model;
}

const [COURT_WIDTH, COURT_HEIGHT] = [8, 10];

/**
 * The lines of an official court: its frame, the middle, a ring and the place of each trainer. Drawn
 * by pieces, counted in cells from its middle, since a block may not stand on another object.
 */
function courtLines([left, low, wide, deep]: readonly [
  number,
  number,
  number,
  number,
]): VoxelModel {
  const model = new VoxelModel();
  const [half, long] = [COURT_WIDTH * 12, COURT_HEIGHT * 12];
  const set = (x: number, y: number, color: VoxelColor): void =>
    model.set(x - (left + wide / 2) * 24, y - (low + deep / 2) * 24, 0, color);
  for (let x = left * 24; x < (left + wide) * 24; x++) {
    for (let y = low * 24; y < (low + deep) * 24; y++) {
      const [u, v] = [Math.abs(x + 0.5), Math.abs(y + 0.5)];
      const far = Math.hypot(u, v);
      const isFrame = u > half - 4 || v > long - 4;
      const isMiddle = v < 2 && far > 46;
      const isRing = far > 42 && far < 46;
      const isBox = v > long - 34 && u < 38 && (v < long - 30 || u > 34);
      if (isFrame || isMiddle || isRing || isBox) {
        set(x, y, CHALK);
      } else if (far <= 42) {
        const isBelt = v < 3.5 || far < 15;
        const isHeart = far < 11;
        set(x, y, isHeart ? CHALK : isBelt ? INDIGO_DARK : y > 0 ? "#8f4a48" : "#c9b897");
      }
    }
  }
  return model;
}

/** A padded block that comes out of the floor: something to stand behind. */
function pad(): VoxelModel {
  const model = new VoxelModel();
  model.box([-11, -8, 0], [10, 7, 1], GOLD_DARK);
  for (let x = -10; x < 10; x++) {
    for (let y = -7; y < 7; y++) {
      const isEdge = Math.min(x + 10, 9 - x, y + 7, 6 - y) < 1;
      model.box([x, y, 2], [x, y, isEdge ? 12 : 13], INDIGO);
      if (!isEdge) {
        model.set(x, y, 13, INDIGO_LIGHT);
      }
    }
  }
  for (let x = -10; x < 10; x++) {
    model.box([x, -7, 9], [x, 6, 10], GOLD);
  }
  for (const y of [-8, 7]) {
    for (let x = -4; x < 4; x++) {
      for (let z = 2; z < 10; z++) {
        const far = Math.hypot(x + 0.5, z - 5.5);
        if (far < 4) {
          model.set(x, y, z, far < 1.5 ? INDIGO_DARK : IVORY);
        }
      }
    }
  }
  return model;
}

/** A short pillar of the hall, and a Poké Ball on a stem: the belt has to be seen from above. */
function post(): VoxelModel {
  const model = new VoxelModel();
  model.box([-9, -9, 0], [8, 8, 3], INDIGO_DARK);
  model.box([-8, -8, 4], [7, 7, 5], GOLD);
  for (let z = 6; z < 20; z++) {
    for (let x = -6; x < 6; x++) {
      for (let y = -6; y < 6; y++) {
        if (Math.hypot(x + 0.5, y + 0.5) < 6.2) {
          const flute = (Math.max(Math.abs(x + 0.5), Math.abs(y + 0.5)) | 0) % 2 === 0;
          model.set(x, y, z, flute ? IVORY_SHADE : IVORY);
        }
      }
    }
  }
  model.box([-7, -7, 20], [6, 6, 21], GOLD);
  model.box([-3, -3, 22], [2, 2, 24], GOLD_DARK);
  const [middle, radius] = [34, 10];
  blob(model, [0, 0, middle], [radius, radius, radius], "#d6504a");
  model.paint((x, y, z) => {
    if (z < 25) {
      return null;
    }
    const up = z + 0.5 - middle;
    // A button towards each corner: one always faces the camera, whichever way it turned.
    const corner = [1, -1].flatMap((a) => [1, -1].map((b) => [a, b] as const));
    const far = Math.min(
      ...corner.map(([a, b]) =>
        Math.hypot(x + 0.5 - a * radius * 0.7, y + 0.5 - b * radius * 0.7, up),
      ),
    );
    if (far < 2.6) {
      return "#ffffff";
    }
    if (far < 4.2 || Math.abs(up) < 1.5) {
      return INK;
    }
    return up < 0 ? IVORY : null;
  });
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `arene-officielle-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const lines = (id: string, piece: readonly [number, number, number, number]): Prop =>
  own(`lignes-${id}`, "Lignes du terrain", 0, () => courtLines(piece), [piece[2], piece[3]]);

export const sheet: MapSheet = {
  id: "arene-officielle",
  name: "Arène officielle",
  region: "Kanto",
  isShipped: true,
  place: "Toutes les Arènes sans salle à elles, le Conseil 4 et les Maîtres.",
  intent:
    "Un terrain officiel tracé sur le parquet, entre deux gradins pleins : la salle dit que le combat compte, sans rien dire du type de celui qui attend. On se bat au centre entre quatre blocs bas, ou on prend l'une des deux estrades le long des gradins.",
  cast: [
    ["pikachu", 6, 4, 0, "south"],
    ["ivysaur", 4, 4, 0, "south"],
    ["wartortle", 9, 4, 0, "south"],
    ["dragonite", 7, 10, 1, "north"],
    ["alakazam", 9, 9, 1, "north"],
    ["machamp", 5, 9, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "slab", halves: 2 }),
    // D: the court. V: the walk around it and the two platforms.
    grounds: halfTurn([
      "VVVVVVVVVVVVVV",
      "VVVVVVVVVVVVVV",
      "VVVVVVVVVVVVVV",
      "VVVDDDDDDDDVVV",
      "VVVDDDDDDDDVVV",
      "VVVDDDDDDDDVVV",
      "VVVDDDDDDDDVVV",
      "VVVDDDDDDDDVVV",
    ]),
    heights: halfTurn([
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "33222222222233",
      "44222222222244",
      "44222222222244",
      "44222222222244",
    ]),
    objects: [
      "..............",
      "s............s",
      "..............",
      "..............",
      "...e..........",
      "...lb....br...",
      "p............p",
      "..............",
      "..............",
      "p..m.........p",
      "...lb....br...",
      "..............",
      "...f..........",
      "..............",
      "t............t",
      "..............",
    ],
    legend: {
      m: { prop: lines("centre", [-4, -2, 8, 4]) },
      e: { prop: lines("bout", [-4, -5, 8, 2]), turns: 2 },
      f: { prop: lines("bout", [-4, -5, 8, 2]) },
      l: { prop: lines("touche", [-4, -3, 1, 1]) },
      r: { prop: lines("touche", [-4, -3, 1, 1]), turns: 2 },
      b: { prop: own("bloc", "Bloc d'entraînement", 0.5, pad) },
      p: { prop: own("colonne", "Colonne", 2, post) },
      s: { prop: kit("statue-rhinoferos") },
      t: { prop: kit("statue-rhinoferos"), turns: 2 },
    },
    walls: roomWalls("arene-officielle", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 3)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 17)],
      "y-max": ["champion", "Mur du champion", championWall],
    }),
    spawns: { 2: [rectangle(4, 0, 6, 2), rectangle(4, 14, 6, 2)] },
  }),
};
