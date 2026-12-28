import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { afloat } from "../../../voxel-parts.js";
import { blob, grain, type Prop } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WHITE = "#f8f6ef";
const PALE = "#dfe9ee";
const BLUE = "#3f86c4";
const BLUE_DARK = "#2b5f97";
const BLUE_LIGHT = "#8cc9ee";
const CORAL = "#ef7d5a";
const SAND = "#f0dcae";
const INK = "#35405a";
const DAYLIGHT = ["#a9e0f5", "#e8f9ff", "#7fc4e4"] as const;
const CAP: readonly VoxelColor[] = [BLUE, BLUE, BLUE, BLUE_LIGHT];
const WALL_HEIGHT = 66;

const wave = (across: number, up: number, middle: number): boolean =>
  Math.abs(up - middle - Math.sin(across * 0.35) * 2) < 1.4;

const STAND: StandLook = {
  parapet: (a, b) =>
    b > 12 ? CORAL : b < 2 ? BLUE_DARK : wave(a, b, 7) ? WHITE : wave(a, b, 4) ? BLUE_LIGHT : BLUE,
  step: [PALE, "#c6dce8"],
  seat: [BLUE, BLUE_DARK],
  wall: {
    height: WALL_HEIGHT,
    cap: CAP,
    paint: (a, b) => {
      const beat = ((a % 56) + 56) % 56;
      if (b > 48 && b < 60 && beat > 5 && beat < 51) {
        return (beat + 60 - b) % 19 > 13 ? DAYLIGHT[1] : DAYLIGHT[0];
      }
      return beat < 3 ? PALE : WHITE;
    },
  },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, {
    height: WALL_HEIGHT,
    cap: CAP,
    paint: (a, b) =>
      b < 3 ? BLUE_DARK : b < 15 ? (wave(a, b, 8) ? WHITE : BLUE) : b === 15 ? CORAL : WHITE,
  });

/** The way in, between two tall windows on the sea. */
function glassWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-30, 0, 60, 50, BLUE_DARK, 3);
  sheet.rect(
    -26,
    0,
    52,
    45,
    (a, b) => {
      const isRail = a < 2 || a > 49 || Math.abs(a - 25.5) < 2 || b > 42;
      return isRail ? WHITE : ((a % 26) + 45 - b) % 23 > 16 ? DAYLIGHT[1] : DAYLIGHT[0];
    },
    3,
  );
  dropSign(sheet, 0, 51);
  for (const u of [-132, -86, 44, 90]) {
    sheet.window(u, 20, 40, 34, BLUE, DAYLIGHT);
  }
  return model;
}

/** A drop of water on a white disc. */
function dropSign(sheet: WallSheet, u: number, z: number): void {
  sheet.rect(
    u - 9,
    z - 9,
    18,
    18,
    (a, b) => {
      const [x, y] = [a - 8.5, b - 8.5];
      if (Math.hypot(x, y) > 9) {
        return null;
      }
      const isDrop = y < 0 ? Math.hypot(x, y + 1.2) < 4.6 : Math.abs(x) < 4.6 - y * 0.75;
      return Math.hypot(x, y) > 7.6 ? BLUE_DARK : isDrop ? BLUE : WHITE;
    },
    6,
  );
}

/** Behind the champion: a fall of water between two banners and the scores. */
function fallWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-42, 0, 84, 56, "#8fa3b5", 4);
  sheet.rect(-42, 52, 84, 4, "#b9c7d2", 8);
  sheet.rect(
    -36,
    0,
    72,
    52,
    (a, b) => {
      const strand = grain(a >> 1, 3, 1);
      const isFoam = b < 6 - Math.abs(((a * 0.7) % 6) - 3) + 2;
      const isStreak = (b + Math.floor(strand * 40)) % 22 < 9;
      return isFoam ? "#ffffff" : isStreak ? "#d5f3ff" : strand > 0.5 ? BLUE_LIGHT : "#66b4e2";
    },
    5,
  );
  for (const u of [-74, 52]) {
    sheet.rect(u, 16, 22, 42, (a, b) => (b < 8 && Math.abs(a - 10.5) > b * 1.4 ? null : CORAL), 2);
    sheet.rect(u, 56, 22, 3, SAND, 4);
    dropSign(sheet, u + 11, 41);
  }
  sheet.rect(-134, 22, 48, 30, INK, 3);
  for (const row of [0, 1]) {
    const tone = row === 0 ? BLUE_LIGHT : CORAL;
    for (let ball = 0; ball < 6; ball++) {
      sheet.rect(-130 + ball * 7, 39 - row * 12, 5, 5, ball < 5 - row ? tone : "#59647c", 4);
    }
  }
  sheet.window(92, 22, 38, 30, BLUE, DAYLIGHT);
  return model;
}

/** A starting block at the end of a pool. */
function divingBlock(): VoxelModel {
  const model = new VoxelModel();
  model.box([-7, -5, 0], [6, 6, 9], WHITE);
  model.box([-7, -7, 10], [6, 6, 11], BLUE);
  model.box([-7, 5, 0], [6, 8, 4], "#c7ccd0");
  new WallSheet(model, -5).rect(-3, 3, 6, 4, CORAL, 1);
  return model;
}

/** A buoy ring on its post. */
function lifebuoy(): VoxelModel {
  const model = new VoxelModel();
  model.box([-1, 0, 0], [0, 1, 20], "#c7ccd0");
  model.box([-5, -4, 0], [4, 5, 1], INK);
  for (let x = -8; x < 8; x++) {
    for (let z = 6; z < 22; z++) {
      const far = Math.hypot(x + 0.5, z - 13.5);
      if (far < 8 && far > 4) {
        const isWhite = Math.floor((Math.atan2(z - 13.5, x + 0.5) * 4) / Math.PI + 8.5) % 2 === 0;
        model.box([x, -4, z], [x, -1, z], isWhite ? WHITE : "#e8573f");
      }
    }
  }
  return model;
}

/** A basin shaped like a shell, water running over its lip. */
function shell(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 2], [9, 9, 2.6], "#b9c7d2", 4);
  blob(model, [0, 0, 8], [4, 4, 7], WHITE, 3);
  for (let x = -11; x < 11; x++) {
    for (let y = -11; y < 11; y++) {
      const angle = Math.atan2(y + 0.5, x + 0.5);
      const rim = 9.6 + Math.cos(angle * 8) * 1.2;
      const far = Math.hypot(x + 0.5, y + 0.5);
      if (far > rim) {
        continue;
      }
      const low = Math.round(13 + (far / rim) ** 2 * 6);
      const isRib = Math.cos(angle * 8) > 0.2;
      model.box([x, y, low], [x, y, low + 2], isRib ? "#ffd9c4" : "#f5a98c");
      if (far < rim - 2) {
        model.box([x, y, low + 1], [x, y, 19], far < 3 ? "#d5f3ff" : "#66b4e2");
      }
    }
  }
  model.box([-1, -1, 19], [0, 0, 25], "#d5f3ff");
  blob(model, [0, 0, 25], [2.6, 2.6, 1.6], "#d5f3ff");
  return model;
}

/** A striped rubber ring left on the water, a ball in it. */
function swimRing(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -10; x < 10; x++) {
    for (let y = -10; y < 10; y++) {
      const off = Math.hypot(x + 0.5, y + 0.5) - 7;
      const thick = Math.sqrt(Math.max(0, 9 - off * off));
      const turn = Math.floor((Math.atan2(y + 0.5, x + 0.5) * 4) / Math.PI + 8) % 2;
      if (thick > 0.6) {
        model.box([x, y, 0], [x, y, Math.round(2 + thick)], turn === 0 ? WHITE : CORAL);
      }
    }
  }
  blob(model, [0, 0, 4], [3.6, 3.6, 3.6], "#f2c14e");
  model.box([-4, -1, 4], [3, 0, 7], "#e2504a");
  return model;
}

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `arene-eau-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
});

const BLOCK = own("plot-depart", "Plot de départ", 0.5, divingBlock);

export const sheet: MapSheet = {
  id: "arene-eau",
  isShipped: true,
  name: "Arène Eau",
  region: "Kanto",
  place: "L'Arène d'Azuria, la piscine d'Ondine.",
  intent:
    "Le milieu se gagne, mais il faut se mouiller : l'eau ralentit tous ceux qui ne sont pas chez eux. La passerelle est droite et étroite, les plots sautent d'un côté à l'autre, les bords sont secs mais longs.",
  cast: [
    ["pikachu", 6, 2, 0, "south"],
    ["bulbasaur", 3, 5, 0, "south"],
    ["charizard", 1, 6, 0, "south"],
    ["starmie", 7, 8, 1, "north"],
    ["goldeen", 9, 5, 1, "north"],
    ["psyduck", 10, 10, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "tiling", halves: 2 }),
    // B: the walkway, the pads and the stage, in old boards.
    grounds: halfTurn([
      "TTTTTTTTTTTTTT",
      "TTTTTTTTTTTTTT",
      "TTTTTTTTTTTTTT",
      "TTwwwwBwwwwwTT",
      "TTwwwwBwwwBwTT",
      "TTwBwwBwwwwwTT",
      "TTwwwBBBBwwwTT",
      "TTwwBBBBBBwwTT",
    ]),
    heights: halfTurn([
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222222222",
      "22222222223222",
      "22232222222222",
      "22222333322222",
      "22223344332222",
    ]),
    objects: [
      "..............",
      "l............l",
      "...d.d..d.d...",
      "..............",
      "...o..........",
      "..............",
      ".....s....o...",
      "..............",
      "..............",
      "...o....s.....",
      "..............",
      "..........o...",
      "..............",
      "...e.e..e.e...",
      "l............l",
      "..............",
    ],
    legend: {
      d: { prop: BLOCK },
      e: { prop: BLOCK, turns: 2 },
      l: { prop: own("bouee-secours", "Bouée de secours", 1, lifebuoy) },
      s: { prop: own("coquille", "Fontaine coquillage", 1, shell) },
      o: { prop: own("anneau", "Anneau flottant", 0.5, () => afloat(swimRing())) },
    },
    walls: roomWalls("arene-eau", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 3)],
      "y-min": ["vitres", "Entrée vitrée", glassWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 8)],
      "y-max": ["cascade", "Cascade", fallWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
