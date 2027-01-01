import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, grain, limb, type Prop } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 66;
const TIMBER: readonly [VoxelColor, VoxelColor, VoxelColor] = ["#4b2f2a", "#6f4635", "#97633f"];
const PLASTER = "#f0e4ca";
const PLASTER_SHADE = "#dccdae";
const PAPER = ["#f6ead0", "#fffaea", "#e3d1a8"] as const;
const RED = "#b8433a";
const RED_DARK = "#8a2f30";
const RED_LIGHT = "#dd6a4c";
const STRAW = "#d8c487";
const STRAW_DARK = "#b79f63";
const ROPE = "#e9dcb6";
const INK = "#33303c";
const IRON: readonly [VoxelColor, VoxelColor] = ["#454a5a", "#7c8496"];
const INDIGO = "#39456f";
const CAP: readonly VoxelColor[] = [TIMBER[0], TIMBER[1], TIMBER[2], "#c08a58"];

/** Planks below, plaster between dark posts, and a strip of paper panes under the roof. */
function hall(a: number, b: number): VoxelColor {
  const beat = ((a % 48) + 48) % 48;
  if (beat < 4) {
    return beat === 3 ? TIMBER[0] : TIMBER[1];
  }
  if (b < 15) {
    return b === 14 ? TIMBER[2] : beat % 9 === 3 ? TIMBER[0] : TIMBER[1];
  }
  if (b > 43 && b < 47) {
    return b === 44 ? TIMBER[0] : TIMBER[1];
  }
  if (b > 46 && b < 61) {
    return beat % 11 === 4 || b === 53 ? TIMBER[2] : PAPER[0];
  }
  return b < 17 || beat === 4 ? PLASTER_SHADE : PLASTER;
}

const STAND: StandLook = {
  parapet: (a, b) => {
    const beat = ((a % 24) + 24) % 24;
    return b > 12 ? TIMBER[2] : b < 2 ? TIMBER[0] : b > 9 ? RED : beat < 2 ? TIMBER[0] : TIMBER[1];
  },
  step: ["#8a5b40", "#b07f56"],
  seat: [RED, RED_DARK],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: hall },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, { height: WALL_HEIGHT, cap: CAP, paint: hall });

/** A sliding pane: paper on a grid of thin laths. */
function pane(
  sheet: WallSheet,
  u: number,
  z: number,
  [wide, high]: readonly [number, number],
): void {
  sheet.rect(u - 2, z - 2, wide + 4, high + 4, TIMBER[0], 2);
  sheet.rect(
    u,
    z,
    wide,
    high,
    (a, b) =>
      a % 9 === 8 || b % 10 === 9 ? TIMBER[2] : (a + high - b) % 31 > 24 ? PAPER[1] : PAPER[0],
    2,
  );
}

/** A lantern of ribbed paper hung from the beam. */
function hungLantern(model: VoxelModel, u: number, z: number): void {
  model.box([u, -5, z + 7], [u, -5, 60], INK);
  model.box([u, -5, 60], [u, 0, 60], INK);
  lantern(model, [u, -5, z]);
}

function lantern(model: VoxelModel, [x, y, z]: readonly [number, number, number]): void {
  for (let row = -6; row <= 6; row++) {
    const reach = 5.6 * Math.sqrt(1 - (row / 9) ** 2);
    const tone = Math.abs(row) > 5 ? INK : row % 3 === 0 ? "#e08a4a" : "#f6b765";
    blob(model, [x + 0.5, y + 0.5, z + row + 0.5], [reach, reach, 0.6], tone);
  }
}

/** The way in: two sliding doors, and a split curtain hung over them. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-36, 0, 72, 52, TIMBER[0], 3);
  for (const u of [-30, 1]) {
    sheet.rect(
      u,
      0,
      29,
      48,
      (a, b) => {
        const isFrame = a < 2 || a > 26 || b < 10 || b > 45;
        return isFrame ? TIMBER[1] : a % 9 === 1 || b % 10 === 9 ? TIMBER[2] : PAPER[0];
      },
      4,
    );
  }
  sheet.rect(-42, 50, 84, 4, TIMBER[2], 8);
  sheet.rect(
    -34,
    32,
    68,
    18,
    (a, b) => {
      const slit = a % 17;
      if (slit === 16 && b < 13) {
        return null;
      }
      return b < 2 ? "#f0e4ca" : slit < 2 ? "#4b5988" : INDIGO;
    },
    7,
  );
  for (const u of [-130, -84, 48, 94]) {
    pane(sheet, u, 20, [35, 20]);
  }
  hungLantern(model, -50, 38);
  hungLantern(model, 49, 38);
  return model;
}

/** Ink hills under a red sun, a river of mist between them. */
function painting(a: number, b: number): VoxelColor {
  const far = 24 + Math.sin(a * 0.11 + 1) * 5 + Math.sin(a * 0.05) * 6;
  const near = 11 + Math.sin(a * 0.085 + 4) * 6 + Math.sin(a * 0.19) * 2;
  if (b < near) {
    return b > near - 2 ? "#5d6470" : "#454b58";
  }
  if (b < far && b > near + 4) {
    return b > far - 2 ? "#9aa09f" : "#b3b6ae";
  }
  return Math.hypot(a - 45, b - 33) < 7.5 ? "#d3503f" : "#f7eed8";
}

/** Behind the champion: a great scroll in an alcove, its red curtain drawn aside. */
function scrollWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-60, 0, 120, 58, TIMBER[0], 2);
  sheet.rect(-54, 6, 108, 50, "#c9a877", 2);
  sheet.rect(-58, 0, 116, 7, (_, b) => (b > 4 ? "#c08a58" : TIMBER[1]), 9);
  sheet.rect(-34, 9, 68, 46, "#7d3a35", 4);
  sheet.rect(-31, 11, 62, 42, painting, 5);
  sheet.rect(-38, 53, 76, 3, INK, 7);
  sheet.rect(-38, 8, 76, 3, INK, 7);
  for (const side of [-1, 1]) {
    // Gathered at a third of its height, it falls in folds.
    sheet.rect(
      side < 0 ? -60 : 38,
      7,
      22,
      52,
      (a, b) => {
        const across = side < 0 ? a : 21 - a;
        const wide = b > 18 ? 7 + ((b - 18) / 34) ** 1.6 * 15 : 9 + (18 - b) * 0.15;
        if (across > wide) {
          return null;
        }
        const isTie = b > 15 && b < 20;
        return isTie ? "#e9b95a" : across % 5 === 0 ? RED_DARK : across % 5 === 2 ? RED_LIGHT : RED;
      },
      7,
    );
  }
  sheet.rect(-62, 57, 124, 4, TIMBER[2], 9);
  for (const u of [-136, 92]) {
    staffs(sheet, u);
  }
  hungLantern(model, -76, 40);
  hungLantern(model, 75, 40);
  return model;
}

/** Wooden swords and staffs laid across two brackets. */
function staffs(sheet: WallSheet, u: number): void {
  for (const across of [6, 36]) {
    sheet.rect(u + across, 19, 3, 26, TIMBER[0], 3);
  }
  for (const [row, tone] of ["#c08a58", "#a8493c", "#c9a877", TIMBER[1]].entries()) {
    const z = 21 + row * 6;
    sheet.rect(u, z, 45, 2, tone, 5);
    if (row % 2 === 0) {
      sheet.rect(u + 2, z - 1, 2, 4, INK, 5);
      sheet.rect(u + 4, z, 9, 2, INK, 5);
    }
  }
}

const [STAGE, CELL] = [6, 24];

/** The mats of the stage: straw laid in a pinwheel, a red border around it. */
function mats(): VoxelModel {
  const model = new VoxelModel();
  const half = (STAGE * CELL) / 2;
  for (let x = 0; x < half * 2; x++) {
    for (let y = 0; y < half * 2; y++) {
      const [column, row] = [Math.floor(x / CELL), Math.floor(y / CELL)];
      const isBorder = column === 0 || row === 0 || column === STAGE - 1 || row === STAGE - 1;
      // Mats of two cells by one; in the middle, every other pair lies crosswise.
      const isAcross = isBorder
        ? row === 0 || row === STAGE - 1
        : (Math.floor((column - 1) / 2) + Math.floor((row - 1) / 2)) % 2 === 0;
      const [along, aside] = isAcross ? [x % CELL, y % CELL] : [y % CELL, x % CELL];
      const isHem = aside < 2 || aside > CELL - 3;
      // A stitch at each cell, so that one still counts them with the grid hidden under the mats.
      const isStitch = along === 0;
      const [cloth, hem, stitch] = isBorder
        ? ["#a94b40", RED_DARK, RED_DARK]
        : [isAcross ? STRAW : "#d0ba7b", "#6b6a45", STRAW_DARK];
      const tone = (isHem ? hem : isStitch ? stitch : cloth) as VoxelColor;
      model.set(x - half, y - half, 0, tone);
    }
  }
  // Where each fighter bows before the bout.
  for (const y of [-26, 23]) {
    model.box([-12, y, 0], [11, y + 2, 0], "#fbf3dc");
  }
  return model;
}

/** A man of straw on a post, his arms out, a bandage where everyone hits. */
function dummy(): VoxelModel {
  const model = new VoxelModel();
  model.box([-8, -2, 0], [7, 1, 2], TIMBER[0]);
  model.box([-2, -8, 0], [1, 7, 2], TIMBER[0]);
  model.box([-2, -2, 2], [1, 1, 14], TIMBER[1]);
  limb(model, [-12, 0, 24], [12, 0, 24], 2.2, 2.2, STRAW_DARK);
  for (const x of [-12, 12]) {
    blob(model, [x, 0, 24], [2.4, 3, 3], ROPE);
  }
  blob(model, [0, 0, 19], [6.6, 5.4, 9], STRAW, 3);
  blob(model, [0, 0, 34], [5.6, 5.2, 5.6], ROPE);
  model.paint((x, y, z) => {
    if (model.colorAt(x, y, z) === STRAW) {
      return z > 14 && z < 20 ? "#f7f0de" : z === 13 || z === 20 ? RED : x > 2 ? STRAW_DARK : null;
    }
    return z === 29 ? RED : null;
  });
  // A target drawn on the chest, a cross for each eye.
  for (let x = -4; x < 4; x++) {
    for (let z = 21; z < 27; z++) {
      const far = Math.hypot(x + 0.5, z - 23.5);
      if (far < 3.2) {
        model.set(x, -6, z, far < 1.5 ? RED : "#f7f0de");
      }
    }
  }
  for (const x of [-3, 2]) {
    model.box([x, -6, 34], [x + 1, -5, 36], INK);
  }
  return model;
}

/** Two shelves of weights, the heaviest at the bottom. */
function weights(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-11, 9]) {
    model.box([x, -6, 0], [x + 1, 5, 2], TIMBER[0]);
    model.box([x, 0, 2], [x + 1, 3, 21], TIMBER[1]);
  }
  for (const [z, y] of [
    [5, -5],
    [15, -2],
  ] as const) {
    model.box([-9, y, z], [8, y + 7, z + 1], TIMBER[2]);
    const size = z === 5 ? 3.4 : 2.6;
    const middle = z + 2 + size;
    for (const [slot, tone] of [RED, IRON[0], INDIGO].entries()) {
      const x = -6 + slot * 6;
      limb(model, [x, y, middle], [x, y + 7, middle], 1, 1, IRON[1]);
      for (const end of [y, y + 6]) {
        blob(model, [x, end, middle], [size * 0.85, 1.8, size], tone, 3);
      }
    }
  }
  return model;
}

/** A barrel drum on its cradle, the skins nailed at both ends. */
function drum(): VoxelModel {
  const model = new VoxelModel();
  for (const y of [-6, 4]) {
    model.box([-10, y, 0], [9, y + 1, 2], TIMBER[0]);
    limb(model, [-9, y + 1, 2], [-5, y + 1, 9], 1.5, 1.5, TIMBER[1]);
    limb(model, [9, y + 1, 2], [5, y + 1, 9], 1.5, 1.5, TIMBER[1]);
  }
  const middle = 17;
  for (let y = -9; y < 9; y++) {
    const isSkin = y === -9 || y === 8;
    const radius = 10.8 - ((y + 0.5) / 9) ** 2 * 1.8;
    for (let x = -11; x < 11; x++) {
      for (let z = middle - 11; z < middle + 11; z++) {
        const [u, v] = [x + 0.5, z + 0.5 - middle];
        const far = Math.hypot(u, v);
        if (far >= radius) {
          continue;
        }
        const isNail = Math.floor((Math.atan2(v, u) * 9) / Math.PI + 18) % 2 === 0;
        const isEdge = y === -8 || y === 7;
        model.set(
          x,
          y,
          z,
          isSkin
            ? far > radius - 1.4
              ? TIMBER[0]
              : far < 3
                ? STRAW
                : "#f7eed8"
            : isEdge
              ? isNail
                ? "#e9b95a"
                : INK
              : grain(Math.floor((Math.atan2(v, u) * 6) / Math.PI), 1, 3) > 0.5
                ? RED
                : RED_DARK,
        );
      }
    }
  }
  return model;
}

/** A paper lantern on a bent post. */
function postLantern(): VoxelModel {
  const model = new VoxelModel();
  model.box([-4, 2, 0], [3, 9, 2], "#8b8790");
  model.box([-3, 3, 3], [2, 8, 4], "#aaa5a8");
  model.box([-1, 5, 5], [0, 6, 40], TIMBER[1]);
  model.box([-1, -5, 38], [0, 9, 39], TIMBER[0]);
  limb(model, [0, 6, 30], [0, 1, 38], 0.9, 0.9, TIMBER[0]);
  model.box([0, -3, 34], [0, -3, 38], INK);
  lantern(model, [0, -3, 27]);
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `arene-combat-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint,
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

export const sheet: MapSheet = {
  id: "arene-combat",
  isShipped: true,
  name: "Arène Combat",
  region: "Lieux communs",
  place: "Les Arènes de type Combat de toutes les régions.",
  intent:
    "Un dojo autour d'une grande estrade de tatamis : tout le monde veut y monter, et le premier coup qui repousse en fait redescendre. On n'y grimpe que par quatre marches ; en bas, les sacs et les mannequins abritent celui qui contourne.",
  cast: [
    ["pikachu", 6, 4, 0, "south"],
    ["hitmonlee", 5, 6, 0, "south"],
    ["bulbasaur", 3, 6, 0, "south"],
    ["machamp", 7, 9, 1, "north"],
    ["lucario", 10, 7, 1, "west"],
    ["hitmonchan", 10, 11, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "slab", halves: 2 }),
    // D: the floor of the dojo. B: the stage and its four steps.
    grounds: halfTurn([
      "DDDDDDDDDDDDDD",
      "DDDDDDDDDDDDDD",
      "DDDDDDDDDDDDDD",
      "DDDDDDDDDDDDDD",
      "DDDDDDBBDDDDDD",
      "DDDDBBBBBBDDDD",
      "DDDDBBBBBBDDDD",
      "DDDDBBBBBBBDDD",
    ]),
    heights: halfTurn([
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222233222222",
      "22224444442222",
      "22224444442222",
      "22224444443222",
    ]),
    objects: [
      "..............",
      "l............l",
      "..............",
      "...m......s...",
      ".d..........r.",
      "..............",
      "..s...........",
      "............m.",
      ".n............",
      "...........t..",
      "....a.........",
      ".e..........f.",
      "...t......n...",
      "..............",
      "k............k",
      "..............",
    ],
    legend: {
      l: { prop: own("lanterne", "Lanterne", 1.5, postLantern), turns: 0 },
      k: { prop: own("lanterne", "Lanterne", 1.5, postLantern), turns: 2 },
      d: { prop: own("tambour", "Tambour", 1, drum), turns: 1 },
      f: { prop: own("tambour", "Tambour", 1, drum), turns: 3 },
      m: { prop: own("mannequin", "Mannequin de paille", 1.5, dummy) },
      n: { prop: own("mannequin", "Mannequin de paille", 1.5, dummy), turns: 2 },
      r: { prop: own("halteres", "Râtelier d'haltères", 0.5, weights), turns: 3 },
      e: { prop: own("halteres", "Râtelier d'haltères", 0.5, weights), turns: 1 },
      s: { prop: kit("arene-combat") },
      t: { prop: kit("arene-combat"), turns: 2 },
      a: { prop: own("tatamis", "Tatamis", 0, mats, [STAGE, STAGE]) },
    },
    walls: roomWalls("arene-combat", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 9)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 21)],
      "y-max": ["alcove", "Alcôve du maître", scrollWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
