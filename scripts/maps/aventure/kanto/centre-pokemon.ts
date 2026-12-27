import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, foliage, grain, limb, type Prop, shade } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { type MapSheet, rectangle } from "../../map-kit.js";
import { CELL, roomWalls } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [13, 15];
const [WIDE, DEEP] = [HEIGHT * CELL, WIDTH * CELL];
const WALL_HEIGHT = 58;
const WALL_THICK = 7;
/** What a sunk wall leaves above the floor: its red cap. */
const WALL_CAP = 4;

const RED = "#d6504a";
const RED_DARK = "#a8363a";
const RED_LIGHT = "#f07f63";
const CREAM = "#ffeccb";
const WHITE = "#fffaf0";
const WOOD = "#c98a52";
const WOOD_DARK = "#9a6238";
const WOOD_LIGHT = "#e3ad72";
const INK = "#3b4252";
const DAYLIGHT = ["#9fdcf5", "#dff6ff", "#a9d98a"] as const;

/** Plaster, wainscot and skirting between two pilasters; the cap is what stays when it sinks. */
function bareWall(length: number, corners: number): VoxelModel {
  const model = new VoxelModel();
  const half = length / 2;
  for (let x = -half - corners; x < half + corners; x++) {
    for (let z = 0; z < WALL_HEIGHT; z++) {
      const beat = (((x + half) % 48) + 48) % 48;
      const isPilaster = beat < 3 || beat > 44;
      const isPanelEdge = beat === 6 || beat === 41;
      let color: VoxelColor = CREAM;
      if (z >= WALL_HEIGHT - WALL_CAP) {
        color = z === WALL_HEIGHT - 1 ? RED_LIGHT : RED;
      } else if (z >= WALL_HEIGHT - 6) {
        color = WHITE;
      } else if (z < 3) {
        color = RED_DARK;
      } else if (z === 18 || z === 19) {
        color = WHITE;
      } else if (z < 18) {
        const isLine = z === 5 || z === 15 || isPanelEdge;
        color = isLine && beat >= 6 && beat <= 41 ? "#d9a58b" : "#f6c49c";
      } else if (isPilaster) {
        color = "#fff4dc";
      } else if (z > WALL_HEIGHT - 9) {
        color = "#e6d6bd";
      }
      model.box([x, 0, z], [x, WALL_THICK - 1, z], color);
    }
  }
  const sheet = new WallSheet(model, 0);
  sheet.rect(-half, 18, length, 2, WHITE, 1);
  sheet.rect(-half, 0, length, 3, RED_DARK, 1);
  sheet.rect(-half, WALL_HEIGHT - 6, length, 2, WHITE, 1);
  return model;
}

function shelves(sheet: WallSheet, u: number, width: number): void {
  const goods: readonly VoxelColor[] = ["#b48be0", "#e2504a", "#f2c14e", "#5fb6e8", "#7ccf7a"];
  sheet.rect(u, 4, width, 40, WOOD_DARK, 1);
  for (const z of [4, 14, 24, 34, 43]) {
    sheet.rect(u, z, width, 2, WOOD_LIGHT, 7);
  }
  for (const side of [u, u + width - 2]) {
    sheet.rect(side, 4, 2, 41, WOOD, 7);
  }
  for (const [row, z] of [6, 16, 26, 36].entries()) {
    for (let slot = 0; slot * 6 + 9 < width; slot++) {
      const tone = goods[(row + Math.floor(slot / 2)) % goods.length] ?? RED;
      sheet.rect(u + 4 + slot * 6, z, 4, 4, tone, 5);
      sheet.rect(u + 5 + slot * 6, z + 4, 2, 1, WHITE, 4);
    }
  }
}

function bookcase(sheet: WallSheet, u: number, width: number): void {
  const spines: readonly VoxelColor[] = ["#4f83bb", "#d6504a", "#5b9f6a", "#e8b54a", "#8a6bb5"];
  sheet.rect(u, 0, width, 42, WOOD, 7);
  for (const [row, z] of [3, 16, 29].entries()) {
    sheet.rect(
      u + 2,
      z,
      width - 4,
      11,
      (across, up) => {
        const book = Math.floor(across / 3);
        const tall = 7 + Math.floor(grain(book, row, 4) * 4);
        const color = spines[Math.floor(grain(book, row, 9) * spines.length)] ?? RED;
        return up >= tall ? "#5a3a2a" : up === tall - 2 ? "#fff2cf" : color;
      },
      8,
    );
  }
}

function plank(sheet: WallSheet, u: number): void {
  sheet.rect(u - 2, 0, 28, 41, WOOD_DARK, 2);
  sheet.rect(u, 0, 24, 39, (across) => (across % 8 === 0 ? "#e8dccb" : WHITE), 2);
  sheet.rect(u + 6, 24, 12, 9, DAYLIGHT[0], 2);
  sheet.rect(u + 6, 30, 5, 3, DAYLIGHT[1], 2);
  sheet.rect(u + 19, 17, 2, 3, "#e8b54a", 4);
}

function notice(
  sheet: WallSheet,
  [u, z]: readonly [number, number],
  [w, h]: readonly [number, number],
  back: VoxelColor,
  mark: VoxelColor,
): void {
  sheet.rect(u, z, w, h, WHITE, 1);
  sheet.rect(u + 1, z + 1, w - 2, h - 2, back, 1);
  sheet.rect(u + 3, z + 3, w - 6, 1, WHITE, 1);
  sheet.rect(u + 3, z + 5, w - 8, 1, WHITE, 1);
  const radius = Math.floor(w / 2) - 3;
  sheet.rect(
    u + 3,
    z + h - 3 - radius * 2,
    radius * 2,
    radius * 2,
    (a, b) => (Math.hypot(a - radius + 0.5, b - radius + 0.5) < radius ? mark : null),
    1,
  );
}

/** Behind the counter: the screen, the shelves and the staff's door. */
function careWall(): VoxelModel {
  const model = bareWall(WIDE, WALL_THICK);
  const sheet = new WallSheet(model, 0);
  sheet.rect(-46, 24, 92, 26, INK, 3);
  sheet.rect(
    -43,
    27,
    86,
    20,
    (across, up) => {
      const beat = across - 48;
      const pulse =
        beat < 0 || beat > 26 ? 10 : [10, 10, 13, 17, 5, 2, 10, 12, 10][Math.floor(beat / 3)];
      return Math.abs(up - (pulse ?? 10)) < 1.5 && across > 34
        ? "#b9ffe0"
        : up % 5 === 0
          ? "#2b7f86"
          : "#256f78";
    },
    4,
  );
  sheet.ball(-26, 37, 8, RED, 5);
  shelves(sheet, 62, 44);
  plank(sheet, -104);
  sheet.window(122, 26, 26, 20, WHITE, DAYLIGHT);
  sheet.window(-148, 26, 26, 20, WHITE, DAYLIGHT);
  notice(sheet, [-70, 27], [16, 20], "#f29fb4", "#ffe08a");
  return model;
}

/** The way in, wide open on the daylight. */
function doorWall(): VoxelModel {
  const model = bareWall(DEEP, 0);
  const sheet = new WallSheet(model, 0);
  sheet.rect(-28, 0, 56, 46, RED, 3);
  sheet.rect(-28, 44, 56, 2, RED_LIGHT, 4);
  sheet.rect(
    -24,
    0,
    48,
    41,
    (across, up) => {
      const isRail = across < 2 || across > 45 || Math.abs(across - 23.5) < 2 || up < 3 || up > 38;
      const slant = (across % 24) + (41 - up);
      return isRail ? WHITE : slant % 23 > 16 ? DAYLIGHT[1] : up < 9 ? DAYLIGHT[2] : DAYLIGHT[0];
    },
    3,
  );
  sheet.rect(-5, 16, 2, 8, "#8a8f98", 5);
  sheet.rect(3, 16, 2, 8, "#8a8f98", 5);
  sheet.ball(0, 45, 7, RED, 5);
  for (const u of [-122, -84, 52, 94]) {
    sheet.window(u, 25, 28, 21, WHITE, DAYLIGHT);
  }
  return model;
}

/** Facing the counter: the region's map, the books, the news. */
function mapWall(): VoxelModel {
  const model = bareWall(WIDE, WALL_THICK);
  const sheet = new WallSheet(model, 0);
  sheet.rect(-34, 22, 68, 30, WOOD, 2);
  sheet.rect(
    -31,
    25,
    62,
    24,
    (a, b) => {
      const land =
        Math.sin(a * 0.13 + 1) * 5 + Math.sin(a * 0.31) * 2 + Math.cos(b * 0.4 + a * 0.08) * 3;
      const isLand = Math.abs(b - 12 - land * 0.5) < 6.5 - Math.abs(a - 31) * 0.08;
      const isTown = (a === 14 || a === 15 || a === 38 || a === 39) && (b === 12 || b === 13);
      return isTown
        ? RED
        : isLand
          ? (a + b) % 9 < 4
            ? "#8ccf73"
            : "#7cc065"
          : b % 6 === 0
            ? "#86c8ec"
            : "#74bbe5";
    },
    3,
  );
  bookcase(sheet, -112, 40);
  bookcase(sheet, 72, 40);
  sheet.window(126, 26, 24, 20, WHITE, DAYLIGHT);
  sheet.window(-150, 26, 24, 20, WHITE, DAYLIGHT);
  notice(sheet, [-60, 27], [16, 20], "#7fb9e6", "#ffffff");
  notice(sheet, [46, 27], [16, 20], "#8fd08a", "#ffe08a");
  return model;
}

/** Two drink machines and a row of windows. */
function restWall(): VoxelModel {
  const model = bareWall(DEEP, 0);
  const sheet = new WallSheet(model, 0);
  for (const [u, body, dark] of [
    [-20, "#4f83bb", "#35588f"],
    [8, RED, RED_DARK],
  ] as const) {
    sheet.rect(u, 0, 24, 44, dark, 9);
    sheet.rect(u + 1, 2, 22, 41, body, 9);
    sheet.rect(
      u + 3,
      19,
      18,
      20,
      (a, b) =>
        b % 7 === 0
          ? "#8a8f98"
          : a % 4 === 3 || b % 7 > 4
            ? "#dff6ff"
            : ((["#e2504a", "#f2c14e", "#7ccf7a", "#b48be0", "#5fb6e8"] as const)[
                (Math.floor(a / 4) + Math.floor(b / 7)) % 5
              ] ?? RED),
      10,
    );
    sheet.rect(u + 4, 6, 12, 6, INK, 10);
    sheet.rect(u + 18, 12, 3, 5, "#ffe08a", 10);
  }
  for (const u of [-122, -80, 50, 94]) {
    sheet.window(u, 25, 28, 21, WHITE, DAYLIGHT);
  }
  return model;
}

/** Five cells of counter, the healing machine at one end. */
function careCounter(): VoxelModel {
  const model = new VoxelModel();
  const half = 58;
  model.box([-half, -9, 0], [half - 1, 8, 2], RED_DARK);
  model.box([-half + 1, -8, 3], [half - 2, 7, 12], WHITE);
  model.box([-half, -10, 13], [half - 1, 9, 15], WOOD_LIGHT);
  model.box([-half, -10, 13], [half - 1, 9, 13], WOOD);
  const sheet = new WallSheet(model, -8);
  sheet.rect(-half + 1, 4, half * 2 - 2, 7, RED, 0);
  sheet.rect(-half + 1, 10, half * 2 - 2, 1, RED_LIGHT, 0);
  sheet.ball(0, 7, 6, RED, 2);
  for (const u of [-44, -30, 28, 42]) {
    sheet.rect(u, 5, 3, 5, WHITE, 0);
  }
  // The machine: six balls on their tray, a glass arch over them.
  model.box([26, -7, 16], [53, 6, 20], "#c7ccd0");
  model.box([26, -7, 20], [53, 6, 20], "#8a8f98");
  for (const x of [31, 39, 47]) {
    for (const y of [-4, 3]) {
      blob(model, [x + 0.5, y, 23], [2.6, 2.6, 2.6], RED);
      model.box([x - 2, y - 3, 20], [x + 3, y + 2, 22], WHITE);
    }
  }
  model.box([26, 4, 21], [53, 6, 32], "#8a8f98");
  model.box([28, 3, 23], [51, 3, 30], "#256f78");
  model.box([31, 3, 26], [40, 3, 27], "#b9ffe0");
  // A screen turned to the nurse and a bell.
  model.box([-42, -2, 16], [-26, 1, 27], INK);
  model.box([-40, 2, 18], [-28, 2, 25], "#5fb6e8");
  blob(model, [-12, -4, 16], [3, 3, 3], "#e8b54a");
  return model;
}

/** Two cells of red bench with a back. */
function sofa(): VoxelModel {
  const model = new VoxelModel();
  model.box([-22, -9, 0], [21, 8, 3], WOOD_DARK);
  model.box([-22, -9, 3], [21, 8, 9], RED);
  model.box([-22, 3, 9], [21, 8, 19], RED);
  model.box([-22, -9, 9], [-18, 8, 13], RED_DARK);
  model.box([17, -9, 9], [21, 8, 13], RED_DARK);
  model.box([-17, -9, 10], [-1, 2, 10], RED_LIGHT);
  model.box([0, -9, 10], [16, 2, 10], RED_LIGHT);
  model.box([-22, 3, 19], [21, 8, 19], RED_LIGHT);
  return model;
}

function pottedPlant(): VoxelModel {
  const model = new VoxelModel();
  for (let z = 0; z < 11; z++) {
    blob(
      model,
      [0, 0, z + 0.5],
      [5.5 + z * 0.22, 5.5 + z * 0.22, 0.6],
      z > 8 ? "#f7f3ea" : z % 4 === 0 ? "#d8cdbd" : "#ebe2d2",
    );
  }
  limb(model, [0, 0, 10], [0, 0, 20], 1.4, 1.2, "#8a5636");
  foliage(model, [0, 0, 27], [9, 9, 10], "#4faa55", { tufts: 14, tuft: 4, seed: 5 });
  shade(model, "#4faa55", ["#2f7d4c", "#4faa55", "#9bd668"]);
  return model;
}

/** The box where Pokemon are stored. */
function terminal(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -6, 0], [9, 8, 14], "#c7ccd0");
  model.box([-10, -6, 0], [9, 8, 1], "#6d727c");
  model.box([-10, -9, 14], [9, 8, 16], "#e6e9eb");
  model.box([-8, -8, 17], [7, -4, 17], INK);
  model.box([-10, 0, 17], [9, 8, 34], "#4f83bb");
  model.box([-10, 0, 34], [9, 8, 35], "#86b6df");
  const sheet = new WallSheet(model, 0);
  sheet.rect(-8, 20, 16, 12, (a, b) => (b % 4 === 1 && a > 1 && a < 12 ? "#ffffff" : "#6fe0c8"), 1);
  return model;
}

/** An island of the shop: potions and balls on both sides, two cells long. */
function shopIsland(): VoxelModel {
  const model = new VoxelModel();
  const goods: readonly VoxelColor[] = ["#b48be0", "#e2504a", "#f2c14e", "#5fb6e8", "#7ccf7a"];
  model.box([-22, -9, 0], [21, 8, 3], "#35588f");
  model.box([-22, -2, 4], [21, 1, 23], "#cfdbe6");
  for (const z of [4, 13]) {
    model.box([-22, -9, z], [21, 8, z], "#86b6df");
    for (const side of [-8, 3]) {
      for (let slot = 0; slot < 6; slot++) {
        const x = -20 + slot * 7;
        const tone = goods[(slot + (z >> 3) * 2 + (side > 0 ? 3 : 0)) % goods.length] ?? RED;
        model.box([x, side, z + 1], [x + 3, side + 3, z + 4], tone);
        model.box([x + 1, side + 1, z + 5], [x + 2, side + 2, z + 6], WHITE);
      }
    }
  }
  model.box([-23, -10, 3], [-21, 9, 23], "#4f83bb");
  model.box([20, -10, 3], [22, 9, 23], "#4f83bb");
  model.box([-23, -4, 23], [22, 3, 25], "#4f83bb");
  model.box([-23, -4, 26], [22, 3, 26], "#86b6df");
  return model;
}

/** Magazines on a low round table. */
function lowTable(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 1], [5, 5, 1.6], WOOD_DARK);
  model.box([-1, -1, 1], [0, 0, 8], WOOD_DARK);
  blob(model, [0, 0, 10], [10, 10, 1.6], WOOD, 4);
  blob(model, [0, 0, 11], [9.4, 9.4, 1], WOOD_LIGHT, 2);
  model.box([-6, -4, 12], [-1, 3, 12], "#4f83bb");
  model.box([-5, -2, 12], [-2, 0, 12], WHITE);
  model.box([1, -5, 12], [6, 1, 12], RED);
  model.box([2, -3, 12], [5, -2, 12], "#ffe08a");
  return model;
}

/** The ball of the Centers, laid in the tiles. */
function floorBall(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -64; x < 64; x++) {
    for (let y = -64; y < 64; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far > 64) {
        continue;
      }
      const isRing = far > 60 || (Math.abs(x + 0.5) < 5 && far > 18) || (far > 14 && far < 20);
      const isJoint = (x + 12) % 24 === 0 || (y + 12) % 24 === 0;
      const red = isJoint ? "#d98474" : "#e89784";
      const pale = isJoint ? "#e6dccb" : "#fff7e6";
      model.set(x, y, 0, isRing ? "#b98f74" : far < 14 ? "#fffaf0" : x < 0 ? red : pale);
    }
  }
  return model;
}

/** Green, so that the cells of an attack still show on it. */
function doorMat(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -34; x < 34; x++) {
    for (let y = -21; y < 21; y++) {
      const rim = Math.min(x + 34, 33 - x, y + 21, 20 - y);
      const stripe = (y >> 1) % 2 === 0 ? "#6fb58c" : "#67ab83";
      model.set(x, y, 0, rim < 3 ? "#3f7f63" : rim < 5 ? "#f2c14e" : stripe);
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
  id: `centre-pokemon-${id}`,
  name,
  family: "Centre Pokémon",
  note: "",
  footprint,
  height,
  build,
});

const COUNTER = own("comptoir", "Comptoir", 1, careCounter, [1, 5]);
const SOFA = own("canape", "Canapé", 0.5, sofa, [1, 2]);
const ISLAND = own("rayon", "Rayon de la Boutique", 1, shopIsland, [2, 1]);

export const sheet: MapSheet = {
  id: "centre-pokemon",
  name: "Centre Pokémon",
  region: "Kanto",
  place: "Le Centre Pokémon de Jadielle, sur la route de la Ligue.",
  intent:
    "Se sentir au chaud dans une pièce sans que les murs cachent le combat. Trois chemins : la salle, à découvert ; derrière le comptoir, à l'étroit ; le salon surélevé, qui domine un peu.",
  cast: [
    ["pikachu", 5, 3, 0, "south"],
    ["bulbasaur", 7, 4, 0, "south"],
    ["chansey", 3, 6, 0, "south"],
    ["snorlax", 6, 10, 1, "north"],
    ["jigglypuff", 9, 8, 1, "west"],
    ["meowth", 4, 11, 1, "north"],
  ],
  draw: () => ({
    heights: Array.from({ length: HEIGHT }, (_, y) =>
      y >= 4 && y <= 10 ? "2222222223333" : "2".repeat(WIDTH),
    ),
    grounds: Array.from({ length: HEIGHT }, (_, y) =>
      y >= 4 && y <= 10 ? "TTTTTTTTTDDDD" : "T".repeat(WIDTH),
    ),
    // Written whole: a long object starts from its lower left cell.
    objects: [
      "p...........p",
      "t............",
      ".............",
      "..i.....i....",
      "............p",
      ".............",
      "............s",
      "..........b..",
      ".............",
      ".c..........s",
      "............p",
      "..i.....i....",
      ".............",
      "t............",
      "p...........p",
    ],
    legend: {
      p: { prop: own("plante", "Plante en pot", 1.5, pottedPlant) },
      t: { prop: own("terminal", "PC de stockage", 1.5, terminal), turns: 0 },
      // A model lies along the rows of the map: a quarter turn lays it along its footprint.
      i: { prop: ISLAND, turns: 1 },
      b: { prop: own("table", "Table basse", 0.5, lowTable) },
      s: { prop: SOFA, turns: 2 },
      c: { prop: COUNTER },
    },
    scenery: [
      { prop: own("sol", "Balle au sol", 0, floorBall), x: 5, y: 7 },
      { prop: own("tapis", "Tapis d'entrée", 0, doorMat), x: 6, y: 0.4, turns: 1 },
    ],
    walls: roomWalls("centre-pokemon", WALL_CAP, {
      "x-min": ["mur-soins", "Mur des soins", careWall],
      "y-min": ["mur-entree", "Mur de l'entrée", doorWall],
      "x-max": ["mur-carte", "Mur de la carte", mapWall],
      "y-max": ["mur-repos", "Mur des distributeurs", restWall],
    }),
    spawns: { 2: [rectangle(3, 0, 7, 2), rectangle(3, 13, 7, 2)] },
  }),
};
