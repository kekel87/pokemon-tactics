import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, foliage, grain, type Prop, shade } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { kit, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, type WallLook } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 14];
const OAK = ["#5a3b2c", "#7d5339", "#a57450", "#c9976a"] as const;
const PLASTER = ["#b9b3a2", "#cbc5b3", "#dad5c4"] as const;
const STONE = ["#6d7178", "#8d9298", "#aeb2b4", "#ccceca"] as const;
const GREEN = ["#24504c", "#2f6a62", "#478a7c"] as const;
const BRASS = ["#8f6a32", "#cc9d4a", "#f4d58a"] as const;
const LEAF = "#ff00ff";
const LAMP = "#ffdc6b";
const INK = "#33323c";

/** Oak panels up to the shoulder, plaster above in wide courses, a beam on top. */
const HALL: WallLook = {
  height: 70,
  cap: [OAK[0], OAK[1], OAK[2], OAK[3]],
  paint: (a, b) => {
    const beat = ((a % 24) + 24) % 24;
    if (b < 4) {
      return OAK[0];
    }
    if (b < 25) {
      const isFrame = beat < 3 || beat > 20 || b < 7 || b > 21;
      const isShade = beat === 3 || b === 21;
      return isFrame ? OAK[2] : isShade ? OAK[0] : OAK[1];
    }
    if (b < 28) {
      return b === 27 ? OAK[3] : OAK[1];
    }
    if (b > 60) {
      return OAK[b > 63 ? 1 : 0];
    }
    const course = Math.floor((b - 28) / 11);
    const block = Math.floor((a + course * 18 + 720) / 36);
    const isJoint = (b - 28) % 11 === 0 || (a + course * 18 + 720) % 36 === 0;
    return isJoint ? PLASTER[0] : PLASTER[grain(block, course, 3) > 0.6 ? 2 : 1];
  },
};

/** A lamp on its bracket. */
function lamp(model: VoxelModel, sheet: WallSheet, u: number): void {
  sheet.rect(u - 2, 36, 4, 10, BRASS[0], 2);
  sheet.rect(u - 1, 38, 2, 2, BRASS[1], 6);
  blob(model, [u, -5, 45], [4.5, 4, 5], LAMP);
  model.box([u - 3, -7, 40], [u + 2, -3, 41], BRASS[1]);
  model.box([u - 2, -6, 50], [u + 1, -4, 51], BRASS[1]);
}

/** Wooden posts that carry the beam: one at each end, and where the wall leaves room. */
function posts(sheet: WallSheet, half: number, between: readonly number[]): void {
  for (const u of [-half, ...between, half - 8]) {
    sheet.rect(u, 0, 8, 66, (a) => (a < 2 ? OAK[3] : a > 5 ? OAK[0] : OAK[1]), 4);
    sheet.rect(u - 2, 0, 12, 6, OAK[0], 5);
  }
}

/** The way in: a double door under a lamp, a map of the floors and a row of hooks beside it. */
function doorWall(): VoxelModel {
  const model = plainWall(WIDTH, 7, HALL);
  const sheet = new WallSheet(model, 0);
  posts(sheet, WIDTH * 12, [-128, 120]);
  sheet.rect(-34, 0, 68, 56, OAK[0], 3);
  sheet.rect(-31, 0, 62, 53, OAK[3], 4);
  sheet.rect(
    -27,
    0,
    54,
    49,
    (a, b) => {
      const leaf = a % 27;
      const isFrame = leaf < 4 || leaf > 22 || b < 5 || b > 44 || (b > 19 && b < 23);
      const isGlass = b > 25 && b < 43 && leaf > 5 && leaf < 21;
      return isGlass ? ((leaf + b) % 13 > 8 ? "#eef9ff" : "#b7dbe6") : isFrame ? OAK[2] : OAK[1];
    },
    4,
  );
  sheet.rect(-1, 0, 2, 49, OAK[0], 5);
  for (const u of [-6, 4]) {
    sheet.rect(u, 18, 2, 8, BRASS[1], 6);
  }
  // A plan of the floors, framed.
  sheet.rect(64, 28, 44, 30, OAK[0], 2);
  sheet.rect(
    66,
    30,
    40,
    26,
    (a, b) => {
      const isLine = b % 8 === 1 || (b % 8 > 1 && a % 13 === (b >> 3) * 4);
      const isHere = Math.hypot(a - 28, b - 5) < 2.4;
      return isHere ? "#d6504a" : isLine ? "#4f83bb" : "#f3ecd8";
    },
    3,
  );
  // Notices pinned on a cork board.
  sheet.rect(-110, 28, 46, 30, OAK[0], 2);
  sheet.rect(-108, 30, 42, 26, "#c79a63", 3);
  const notes: readonly (readonly [number, number, number, number, VoxelColor])[] = [
    [-105, 42, 11, 12, "#fff7e6"],
    [-91, 44, 9, 9, "#f7dc7c"],
    [-79, 40, 10, 14, "#fff7e6"],
    [-103, 32, 9, 8, "#a8d8e8"],
    [-90, 32, 13, 9, "#fff7e6"],
  ];
  for (const [u, z, wide, tall, tone] of notes) {
    sheet.rect(u, z, wide, tall, (_, b) => (b % 3 === 1 && b < tall - 3 ? STONE[2] : tone), 4);
    sheet.rect(u + (wide >> 1), z + tall - 2, 1, 1, "#d6504a", 5);
  }
  lamp(model, sheet, -46);
  lamp(model, sheet, 46);
  return model;
}

/** The far end: a wide stair that goes up into the light, between two tall hangings. */
function stairWall(): VoxelModel {
  const model = plainWall(WIDTH, 7, HALL);
  const sheet = new WallSheet(model, 0);
  posts(sheet, WIDTH * 12, [-104, 96]);
  const arch = (a: number, b: number, wide: number, tall: number): boolean => {
    const x = Math.abs(a - wide / 2 + 0.5);
    return b < tall - wide / 3 || Math.hypot(x, (b - tall + wide / 3) * 1.5) < wide / 2;
  };
  sheet.rect(
    -42,
    0,
    84,
    62,
    (a, b) => (arch(a, b, 84, 62) ? STONE[(a + b) % 12 < 1 ? 1 : 2] : null),
    3,
  );
  sheet.rect(
    -35,
    0,
    70,
    55,
    (a, b) => {
      if (!arch(a, b, 70, 55)) {
        return null;
      }
      const step = Math.floor(b / 5);
      if (b < 40) {
        // Each step, its edge in the light; the carpet goes up in the middle.
        const isCarpet = Math.abs(a - 34.5) < 15;
        const isEdge = b % 5 === 4;
        const isTrim = Math.abs(Math.abs(a - 34.5) - 13) < 1;
        return isCarpet
          ? isTrim
            ? BRASS[1]
            : GREEN[isEdge ? 2 : step % 2 === 0 ? 0 : 1]
          : isEdge
            ? STONE[3]
            : STONE[step < 3 ? 1 : 0];
      }
      return b > 47 ? "#fff1c4" : "#f3d896";
    },
    3,
  );
  for (const u of [-34, 28]) {
    // The post where the handrail ends.
    sheet.rect(u, 0, 6, 24, (a) => (a < 1 ? OAK[3] : a > 4 ? OAK[0] : OAK[1]), 6);
    sheet.rect(u - 1, 24, 8, 2, BRASS[1], 7);
    blob(model, [u + 3, -4, 29], [3.4, 3.4, 3.4], BRASS[1]);
  }
  for (const u of [-84, 60]) {
    sheet.rect(
      u,
      16,
      24,
      42,
      (a, b) => {
        const isHem = a < 2 || a > 21 || b < 4;
        const isMark = Math.abs(Math.abs(a - 11.5) + Math.abs(b - 24) - 8) < 1.6;
        return isHem || isMark ? BRASS[1] : b % 14 < 7 ? GREEN[1] : GREEN[0];
      },
      2,
    );
    sheet.rect(u - 2, 57, 28, 3, BRASS[2], 4);
  }
  lamp(model, sheet, -126);
  lamp(model, sheet, 126);
  return model;
}

const BOOKS: readonly VoxelColor[] = [
  "#a8433f",
  "#4f83bb",
  "#5b9f6a",
  "#d9a441",
  "#7a5f9a",
  "#e8dcc0",
];

/** Books and boxes from the floor to the lamps. */
function shelf(sheet: WallSheet, u: number, wide: number, seed: number): void {
  sheet.rect(u, 0, wide, 54, OAK[0], 6);
  sheet.rect(u - 1, 54, wide + 2, 3, OAK[3], 8);
  for (let row = 0; row < 4; row++) {
    sheet.rect(
      u + 3,
      3 + row * 13,
      wide - 6,
      11,
      (a, b) => {
        const book = Math.floor(a / 4);
        const pick = grain(book, row, seed);
        const tall = 6 + Math.floor(pick * 5);
        if (pick < 0.14 || b >= tall) {
          return "#3e2a22";
        }
        const tone = BOOKS[Math.floor(grain(book, row, seed + 1) * BOOKS.length)] ?? OAK[3];
        return a % 4 === 3 ? OAK[0] : b === tall - 2 ? BRASS[2] : tone;
      },
      6,
    );
    sheet.rect(u + 2, 1 + row * 13, wide - 4, 2, OAK[2], 7);
  }
}

/** Behind the gallery: shelves, and between them a wide picture of a valley. */
function galleryWall(): VoxelModel {
  const model = plainWall(HEIGHT, 7, HALL);
  const sheet = new WallSheet(model, 0);
  posts(sheet, HEIGHT * 12, [-84, 76]);
  for (const [index, u] of [-150, 94].entries()) {
    shelf(sheet, u, 56, 4 + index * 7);
  }
  sheet.rect(-44, 28, 88, 34, BRASS[0], 3);
  sheet.rect(-42, 30, 84, 30, BRASS[2], 3);
  sheet.rect(
    -40,
    32,
    80,
    26,
    (a, b) => {
      const far = 13 + Math.sin(a * 0.12) * 5 + Math.sin(a * 0.31) * 2;
      const near = 7 + Math.sin(a * 0.09 + 2) * 4;
      const isRiver = b < 6 && Math.abs(a - 38 - b * 1.6) < 6 - b * 0.7;
      const isSun = Math.hypot(a - 60, b - 20) < 3.5;
      return isRiver
        ? "#8fd0e8"
        : b < near
          ? "#5b9f6a"
          : b < far
            ? "#7fa6a8"
            : isSun
              ? "#fff1c4"
              : b > 18
                ? "#a9cfe0"
                : "#d8e6dc";
    },
    4,
  );
  lamp(model, sheet, -64);
  lamp(model, sheet, 64);
  return model;
}

/** The working side: pipes and their valve, a cabinet of switches, a clock. */
function serviceWall(): VoxelModel {
  const model = plainWall(HEIGHT, 7, HALL);
  const sheet = new WallSheet(model, 0);
  posts(sheet, HEIGHT * 12, [-156, 94]);
  for (const [index, z] of [50, 56].entries()) {
    for (let x = -160; x < -20; x++) {
      const isRing = (x + 400) % 34 < 3;
      const y = -5 - index;
      const tone = isRing ? BRASS[0] : index === 0 ? "#b8744a" : STONE[2];
      model.box([x, y, z], [x, y + 3, z + 3], tone);
    }
  }
  for (const [u, z] of [
    [-132, 50],
    [-24, 56],
  ] as const) {
    sheet.rect(u, 0, 4, z + 4, u === -132 ? "#b8744a" : STONE[2], 6);
    sheet.rect(u - 1, 24, 6, 3, BRASS[0], 7);
  }
  sheet.rect(
    -137,
    30,
    14,
    14,
    (a, b) => {
      const far = Math.hypot(a - 6.5, b - 6.5);
      const isSpoke = Math.abs(a - 6.5) < 1 || Math.abs(b - 6.5) < 1;
      return far < 7 && (far > 4.8 || isSpoke) ? "#d6504a" : null;
    },
    9,
  );
  // The switches.
  sheet.rect(-104, 6, 62, 40, STONE[0], 6);
  for (const [door, u] of [-102, -72].entries()) {
    sheet.rect(u, 8, 28, 36, (a, b) => (a < 1 || b > 34 ? STONE[3] : STONE[2]), 7);
    sheet.rect(u + 4, 28, 20, 11, INK, 7);
    for (let light = 0; light < 3; light++) {
      const tone = (["#7ccf7a", "#f2c14e", "#7ccf7a", "#d6504a"] as const)[(light + door) % 4];
      sheet.rect(u + 6 + light * 6, 32, 4, 4, tone ?? INK, 8);
    }
    for (let slot = 0; slot < 4; slot++) {
      sheet.rect(u + 6, 11 + slot * 3, 16, 1, STONE[0], 8);
    }
  }
  sheet.rect(
    -14,
    32,
    28,
    28,
    (a, b) => {
      const [x, y] = [a - 13.5, b - 13.5];
      const far = Math.hypot(x, y);
      const isHand =
        (Math.abs(x) < 1 && y > 0 && y < 9) || (Math.abs(y - x * 0.5) < 1 && x > 0 && x < 7);
      const isMark = far > 9.5 && far < 11.5 && (Math.abs(x) < 1 || Math.abs(y) < 1);
      return far > 14 ? null : far > 12 ? BRASS[1] : isHand || isMark ? INK : "#fff7e6";
    },
    3,
  );
  shelf(sheet, 48, 40, 21);
  lamp(model, sheet, 30);
  // Coats and a ladder at the end of the wall.
  for (let z = 0; z < 58; z++) {
    for (const u of [108, 124]) {
      model.box([u, -6, z], [u + 2, -4, z], OAK[2]);
    }
    if (z % 9 === 5) {
      model.box([108, -6, z], [126, -5, z + 1], OAK[3]);
    }
  }
  return model;
}

/** Two cells wide, from the door to the stair. */
function carpet(): VoxelModel {
  const model = new VoxelModel();
  const [half, long] = [22, HEIGHT * 12];
  for (let x = -half; x < half; x++) {
    for (let y = -long; y < long; y++) {
      const [u, v] = [Math.abs(x + 0.5), Math.abs(y + 0.5)];
      const beat = (v + 24) % 48;
      const mark = u + Math.abs(beat - 24);
      const isHem = u > half - 2;
      const isBand = u > half - 6 && u < half - 4;
      const isMark = Math.abs(mark - 10) < 1.6 || mark < 3;
      model.set(x, y, 0, isHem ? GREEN[0] : isBand || isMark ? BRASS[1] : GREEN[1]);
    }
  }
  return model;
}

/** A square pillar of stone, bound with oak and brass. */
function pillar(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 4], STONE[0]);
  model.box([-9, -9, 5], [8, 8, 7], STONE[3]);
  for (let z = 8; z < 42; z++) {
    for (let x = -7; x < 7; x++) {
      for (let y = -7; y < 7; y++) {
        const [u, v] = [Math.abs(x + 0.5), Math.abs(y + 0.5)];
        if (Math.min(u, v) > 5 && Math.max(u, v) > 6) {
          continue;
        }
        const isGroove = Math.min(u, v) < 1 && z > 12 && z < 34;
        model.set(x, y, z, isGroove || z % 14 === 8 ? STONE[1] : STONE[z % 28 < 14 ? 2 : 3]);
      }
    }
  }
  model.box([-8, -8, 36], [7, 7, 38], BRASS[1]);
  model.box([-9, -9, 42], [8, 8, 43], OAK[0]);
  model.box([-10, -10, 44], [9, 9, 47], OAK[1]);
  model.box([-10, -10, 47], [9, 9, 47], OAK[2]);
  return model;
}

/** One cell of the rail along the gallery. */
function rail(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-12, -7, -2, 3, 8]) {
    model.box([x, -10, 0], [x + 1, -9, 12], OAK[2]);
  }
  model.box([-12, -11, 0], [11, -8, 1], OAK[0]);
  model.box([-12, -11, 12], [11, -8, 13], OAK[1]);
  model.box([-12, -11, 14], [11, -8, 14], OAK[3]);
  for (const x of [-12, 9]) {
    model.box([x, -11, 0], [x + 2, -8, 16], OAK[0]);
    model.box([x, -11, 17], [x + 2, -8, 17], BRASS[1]);
  }
  return model;
}

/** The desk of whoever watches the hall, two cells: a lamp, a register, a bell. */
function desk(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -22; x < 22; x++) {
    const isPanel = (x + 22) % 11 > 1 && (x + 22) % 11 < 9;
    model.box([x, -8, 0], [x, 8, 17], OAK[1]);
    model.box([x, -8, 4], [x, -8, 14], isPanel ? OAK[2] : OAK[0]);
    model.box([x, 8, 4], [x, 8, 14], isPanel ? OAK[2] : OAK[0]);
  }
  model.box([-24, -10, 18], [23, 10, 19], OAK[3]);
  model.box([-24, -10, 18], [23, -10, 18], BRASS[0]);
  model.box([-7, -5, 20], [6, 4, 20], "#fff7e6");
  model.box([0, -5, 20], [0, 4, 21], "#d8ccb4");
  for (const y of [-3, -1, 1, 3]) {
    model.box([-5, y, 21], [-2, y, 21], STONE[1]);
    model.box([2, y, 21], [5, y, 21], STONE[1]);
  }
  model.box([-18, 0, 20], [-13, 5, 20], BRASS[0]);
  model.box([-16, 2, 21], [-15, 3, 29], BRASS[1]);
  model.box([-19, -1, 29], [-12, 6, 32], GREEN[1]);
  model.box([-18, 0, 28], [-13, 5, 28], LAMP);
  blob(model, [15, 0, 21], [3, 3, 2.4], BRASS[2]);
  model.box([14, -1, 24], [15, 0, 24], BRASS[0]);
  return model;
}

/** A green plant in a glazed pot. */
function plant(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 0; z < 13; z++) {
    blob(
      model,
      [0, 0, z + 0.5],
      [6 + z * 0.22, 6 + z * 0.22, 0.6],
      z > 10 ? "#e8dcc0" : z === 6 ? BRASS[1] : "#4f7f9a",
    );
  }
  blob(model, [0, 0, 13], [7, 7, 0.8], OAK[0]);
  foliage(model, [0, 0, 24], [10, 10, 11], LEAF, { seed: 6, tufts: 14, tuft: 5 });
  shade(model, LEAF, ["#256044", "#3d8a50", "#7dbb58"]);
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `grand-hall-${id}`,
  name,
  family: "Intérieur",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

const reflected = (half: readonly string[]): string[] => [...half, ...[...half].reverse()];

export const sheet: MapSheet = {
  id: "grand-hall",
  name: "Grand hall",
  region: "Lieux communs",
  isShipped: true,
  place: "L'intérieur des tours, des centrales, des repaires et des grands bâtiments.",
  intent:
    "Un hall traversé par un long tapis, entre une galerie surélevée et un coin d'intendance encombré de caisses. Le tapis est le chemin le plus court et le plus exposé ; la galerie domine et l'on en saute, les caisses et les piliers cachent celui qui longe le mur.",
  cast: [
    ["pikachu", 6, 3, 0, "south"],
    ["growlithe", 8, 4, 0, "south"],
    ["gastly", 1, 5, 0, "south"],
    ["magnemite", 7, 10, 1, "north"],
    ["raticate", 5, 9, 1, "north"],
    ["porygon", 10, 9, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "dark-wood", halves: 2 }),
    // D: the gallery and its steps. T: the floor of the hall.
    grounds: reflected([
      "TTTTTTTTTTTTTT",
      "TTTTTTTTTTTTTT",
      "TTTTTTTTTTTTTT",
      "DDDTTTTTTTTTTT",
      "DDDTTTTTTTTTTT",
      "DDDTTTTTTTTTTT",
      "DDDTTTTTTTTTTT",
    ]),
    heights: reflected([
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "33322222222222",
      "44422222222222",
      "44422222222222",
      "44422222222222",
    ]),
    objects: [
      "p............p",
      "..............",
      "............cc",
      ".............c",
      "....P....P.c..",
      "..r...........",
      "....b.........",
      ".........e.d..",
      "..r...........",
      "....P....P.c..",
      ".............c",
      "............cc",
      "..............",
      "p.....t......p",
    ],
    legend: {
      t: { prop: own("tapis", "Long tapis", 0, carpet, [2, HEIGHT]) },
      P: { prop: own("pilier", "Pilier", 2, pillar) },
      r: { prop: own("balustrade", "Balustrade", 0.5, rail), turns: 1 },
      d: { prop: own("comptoir", "Comptoir", 1, desk, [2, 1]), turns: 3 },
      p: { prop: own("plante", "Plante en pot", 1.5, plant) },
      c: { prop: kit("caisses") },
      b: { prop: kit("banc"), turns: 1 },
      e: { prop: kit("banc"), turns: 3 },
    },
    walls: roomWalls("grand-hall", 4, {
      "x-min": ["bibliotheque", "Mur de la galerie", galleryWall],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["intendance", "Mur de l'intendance", serviceWall],
      "y-max": ["escalier", "Grand escalier", stairWall],
    }),
    spawns: { 2: [rectangle(4, 0, 6, 2), rectangle(4, 12, 6, 2)] },
  }),
};
