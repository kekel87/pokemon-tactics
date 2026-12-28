import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, type Prop } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const YELLOW = "#f6c945";
const YELLOW_LIGHT = "#ffe89a";
const STEEL: readonly [VoxelColor, VoxelColor, VoxelColor] = ["#4a5468", "#6b7890", "#98a6ba"];
const NAVY = "#2e3650";
const PLASTER = "#d9dce2";
const SPARK = "#9be8ff";
const RED = "#d6504a";
const DAYLIGHT = ["#a9d4ee", "#e4f5ff", "#7fb4d8"] as const;
const CAP: readonly VoxelColor[] = [STEEL[0], YELLOW, YELLOW, YELLOW_LIGHT];

const isHazard = (across: number, up: number): boolean => (((across + up) % 16) + 16) % 16 < 8;

const STAND: StandLook = {
  parapet: (a, b) =>
    b > 12 ? YELLOW_LIGHT : b < 2 ? NAVY : isHazard(a, b) && b > 3 && b < 11 ? YELLOW : NAVY,
  step: ["#aab3c2", "#c3cad6"],
  seat: [YELLOW, "#c99a2c"],
  wall: {
    height: 66,
    cap: CAP,
    paint: (a, b) => {
      const beat = ((a % 48) + 48) % 48;
      // Two cables run along the whole hall.
      const cable = Math.abs(b - 52 - Math.sin(a * 0.131) * 3) < 1.2;
      return cable ? RED : beat < 4 ? STEEL[1] : b > 60 ? STEEL[0] : PLASTER;
    },
  },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, {
    height: 66,
    cap: CAP,
    paint: (a, b) =>
      b < 2 ? NAVY : b < 12 ? (isHazard(a, b) ? YELLOW : NAVY) : b < 14 ? STEEL[2] : PLASTER,
  });

/** A bolt in a disc. */
function bolt(sheet: WallSheet, u: number, z: number, out: number): void {
  sheet.rect(
    u - 10,
    z - 10,
    20,
    20,
    (a, b) => {
      const [x, y] = [a - 9.5, b - 9.5];
      const far = Math.hypot(x, y);
      if (far > 10) {
        return null;
      }
      const isBolt =
        y > -0.5 ? Math.abs(x - y * 0.55 + 1) < 2.6 : Math.abs(x - y * 0.55 - 1.4) < 2.2 + y * 0.12;
      return far > 8.4 ? NAVY : isBolt ? "#fff7d6" : YELLOW;
    },
    out,
  );
}

/** The way in, between tall windows on the harbour. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-31, 0, 62, 51, STEEL[0], 3);
  sheet.rect(
    -26,
    0,
    52,
    45,
    (a, b) => {
      const isRail = a < 2 || a > 49 || Math.abs(a - 25.5) < 2 || b > 42;
      return isRail ? YELLOW : ((a % 26) + 45 - b) % 23 > 16 ? DAYLIGHT[1] : DAYLIGHT[0];
    },
    3,
  );
  bolt(sheet, 0, 52, 6);
  for (const u of [-136, -88, 48, 96]) {
    sheet.window(u, 20, 40, 34, STEEL[0], DAYLIGHT);
  }
  return model;
}

/** Behind the champion: the generators, their dials, and the great board of the hall. */
function machineWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-46, 16, 92, 42, NAVY, 3);
  sheet.rect(
    -43,
    19,
    86,
    36,
    (a, b) => {
      // A wave of current across the board.
      const wave = Math.abs(b - 17 - Math.sin(a * 0.24) * 9 * Math.sin(a * 0.036)) < 1.3;
      return wave ? SPARK : a % 12 === 0 || b % 9 === 0 ? "#2b5061" : "#1d3a49";
    },
    4,
  );
  bolt(sheet, 0, 37, 7);
  for (const u of [-142, -96, 58, 104]) {
    sheet.rect(u, 0, 38, 50, STEEL[1], 6);
    sheet.rect(u, 48, 38, 3, STEEL[2], 7);
    sheet.rect(u + 4, 28, 30, 16, NAVY, 7);
    for (const [slot, dial] of [u + 11, u + 26].entries()) {
      sheet.rect(
        dial - 6,
        30,
        12,
        12,
        (a, b) => {
          const far = Math.hypot(a - 5.5, b - 5.5);
          const isNeedle = b > 5 && Math.abs(a - 5.5 - (slot === 0 ? 0.6 : -0.6) * (b - 5)) < 1;
          return far > 6 ? null : isNeedle ? RED : "#fff7e6";
        },
        8,
      );
    }
    for (let light = 0; light < 5; light++) {
      const pick = grain(u, light, 2);
      const tone = pick < 0.34 ? YELLOW : pick < 0.67 ? "#7ccf7a" : RED;
      sheet.rect(u + 5 + light * 6, 21, 4, 4, tone, 8);
    }
    for (let vent = 0; vent < 4; vent++) {
      sheet.rect(u + 6, 4 + vent * 4, 26, 2, STEEL[0], 7);
    }
  }
  return model;
}

/** One cell of the barrier: two posts and three arcs of current between them. */
function barrier(): VoxelModel {
  const model = new VoxelModel();
  model.box([-12, -4, 0], [11, 3, 2], NAVY);
  for (let x = -12; x < 12; x++) {
    model.box([x, -5, 0], [x, 4, 1], isHazard(x, 0) ? YELLOW : NAVY);
  }
  for (const x of [-11, 7]) {
    model.box([x, -2, 2], [x + 3, 1, 23], STEEL[1]);
    model.box([x, -2, 8], [x + 3, 1, 9], STEEL[2]);
    model.box([x, -2, 15], [x + 3, 1, 16], STEEL[2]);
    blob(model, [x + 2, 0, 25], [3, 3, 3], YELLOW);
  }
  for (const [row, z] of [7, 13, 19].entries()) {
    for (let x = -7; x < 7; x++) {
      const jag = Math.abs(((((x + row * 3 + 14) % 6) + 6) % 6) - 3) - 1;
      model.box([x, -1, z + jag], [x, 0, z + jag + 1], row === 1 ? YELLOW_LIGHT : SPARK);
    }
  }
  return model;
}

/** A dustbin, its lid ajar: the switch could be under it. */
function dustbin(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 0; z < 15; z++) {
    const radius = 6.6 + z * 0.1;
    for (let x = -9; x < 9; x++) {
      for (let y = -9; y < 9; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (far < radius) {
          const angle = Math.atan2(y + 0.5, x + 0.5);
          const isRib = Math.floor((angle * 9) / Math.PI + 18) % 2 === 0;
          model.set(x, y, z, z === 4 || z === 11 ? STEEL[2] : isRib ? "#6f9a8c" : "#5b8276");
        }
      }
    }
  }
  blob(model, [1, 0, 16], [9.4, 9, 1.8], STEEL[2], 3);
  blob(model, [1, 0, 18], [6, 6, 1.4], STEEL[1]);
  model.box([-1, -1, 19], [2, 0, 21], NAVY);
  return model;
}

/** The same bin on its side, its lid rolled off and some paper out of it. */
function tippedBin(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -9; x < 6; x++) {
    const radius = 6.6 + (x + 9) * 0.1;
    for (let y = -9; y < 9; y++) {
      for (let z = 0; z < 16; z++) {
        const far = Math.hypot(y + 0.5, z - 7.5);
        if (far < radius && (x < 3 || far > radius - 1.6)) {
          const angle = Math.atan2(z - 7.5, y + 0.5);
          const isRib = Math.floor((angle * 9) / Math.PI + 18) % 2 === 0;
          const isBand = x === -5 || x === 2;
          model.set(x, y, z, isBand ? STEEL[2] : isRib ? "#6f9a8c" : "#5b8276");
        }
      }
    }
  }
  model.box([2, -5, 2], [2, 4, 12], NAVY);
  blob(model, [6, -7, 1], [5, 4.5, 1.4], STEEL[2], 3);
  blob(model, [7, 2, 1.5], [2.4, 2.2, 2.2], "#f1ead8");
  blob(model, [9, 6, 1], [2, 2, 1.8], "#dcd3bd");
  return model;
}

/** A wooden drum of red cable. */
function cableDrum(): VoxelModel {
  const model = new VoxelModel();
  for (const z of [0, 12]) {
    blob(model, [0, 0, z + 1.5], [10, 10, 1.6], "#c98a52", 4);
  }
  for (let z = 3; z < 12; z++) {
    blob(model, [0, 0, z + 0.5], [7.5, 7.5, 0.6], z % 2 === 0 ? RED : "#a83a38");
  }
  blob(model, [0, 0, 14], [2.4, 2.4, 0.8], NAVY);
  model.box([7, -2, 0], [11, -1, 1], RED);
  return model;
}

/** Two big batteries strapped on a pallet, a light on each. */
function batteries(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -8, 0], [9, 7, 1], "#a8713f");
  for (const x of [-9, 1]) {
    model.box([x, -6, 2], [x + 7, 5, 13], NAVY);
    model.box([x, -6, 5], [x + 7, 5, 8], YELLOW);
    model.box([x + 1, -4, 14], [x + 2, -3, 15], RED);
    model.box([x + 5, -4, 14], [x + 6, -3, 15], STEEL[2]);
    model.box([x + 3, -7, 10], [x + 4, -7, 11], SPARK);
  }
  return model;
}

/** A coil on its base, a spark at the top. */
function coil(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 2], [10, 10, 3], STEEL[0], 5);
  model.box([-3, -3, 3], [2, 2, 26], STEEL[1]);
  for (let ring = 0; ring < 5; ring++) {
    const size = 8.4 - ring * 0.7;
    blob(model, [0, 0, 8 + ring * 4], [size, size, 1.5], ring % 2 === 0 ? "#d98a4a" : "#b96c38", 3);
  }
  blob(model, [0, 0, 30], [6, 6, 5], YELLOW);
  blob(model, [-1.5, -1.5, 32], [3, 3, 2.6], YELLOW_LIGHT);
  return model;
}

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `arene-electrik-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
});

export const sheet: MapSheet = {
  id: "arene-electrik",
  isShipped: true,
  name: "Arène Électrik",
  region: "Kanto",
  place: "L'Arène de Carmin sur Mer, chez le Major Bob.",
  intent:
    "Deux barrières électriques décalées dessinent un grand S. On fait le tour à découvert sur la passerelle, ou on se glisse par une brèche d'une case, où l'autre camp n'a qu'à attendre.",
  cast: [
    ["bulbasaur", 5, 4, 0, "south"],
    ["sandshrew", 2, 5, 0, "south"],
    ["charmander", 8, 4, 0, "south"],
    ["raichu", 7, 8, 1, "north"],
    ["voltorb", 4, 10, 1, "north"],
    ["magneton", 11, 11, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "slab", halves: 2 }),
    // V: the raised walkway between the barriers.
    grounds: halfTurn([
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "VVVVVVVVVVVVVV",
    ]),
    heights: halfTurn([...Array.from({ length: 7 }, () => "2".repeat(WIDTH)), "3".repeat(WIDTH)]),
    objects: halfTurn([
      "..............",
      "c............c",
      "...p......t...",
      "......k.......",
      ".a.......p...k",
      "....p.........",
      "bb.bbbbbb.....",
      "..............",
    ]),
    legend: {
      b: { prop: own("barriere", "Barrière électrique", 1, barrier) },
      p: { prop: own("poubelle", "Poubelle", 0.5, dustbin) },
      t: { prop: own("poubelle-renversee", "Poubelle renversée", 0.5, tippedBin) },
      k: { prop: own("touret", "Touret de câble", 0.5, cableDrum) },
      a: { prop: own("batteries", "Batteries", 0.5, batteries) },
      c: { prop: own("bobine", "Bobine", 1.5, coil) },
    },
    walls: roomWalls("arene-electrik", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 5)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 12)],
      "y-max": ["machines", "Mur des machines", machineWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
