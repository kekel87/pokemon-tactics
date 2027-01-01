import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { blob, boulder, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { WallSheet } from "../../../voxel-props/sheet.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";
import { plainWall, roomWalls, STAND_DEPTH, type StandLook, stand } from "../../room-kit.js";

const [WIDTH, HEIGHT] = [14, 16];
const WALL_HEIGHT = 66;
const WHITE = "#f7fbfd";
const SNOW: Ramp = ["#b9d3e6", "#e3eff7", "#ffffff"];
const ICE: Ramp = ["#5f9fd0", "#9ad0ec", "#dcf6ff"];
const FROST = "#cfe3ee";
const PANEL = "#e6eff4";
const PANEL_SHADE = "#cddbe5";
const VIOLET = "#5d66ad";
const VIOLET_DARK = "#3f4683";
const VIOLET_LIGHT = "#8d97d8";
const WOOL = "#d8546a";
const INK = "#2f3a5c";
const DAYLIGHT = ["#b5def0", "#effbff", "#8cc3df"] as const;
const CAP: readonly VoxelColor[] = [VIOLET, VIOLET, WHITE, WHITE];

/** How far the icicles under the cap come down, in points of uneven length. */
function icicle(across: number): number {
  const slot = Math.floor((across + 700) / 7);
  const near = Math.abs(((across + 700) % 7) - 3);
  const long = 3 + grain(slot, 2, 5) * 11;
  return Math.max(1, long * (1 - near / 3.6));
}

/** Pale panels, rimed towards the floor. */
function hall(a: number, b: number): VoxelColor {
  const beat = ((a % 42) + 42) % 42;
  if (b > WALL_HEIGHT - 5 - icicle(a)) {
    return b > WALL_HEIGHT - 8 ? WHITE : ICE[1];
  }
  return beat < 2 ? PANEL_SHADE : beat === 2 ? WHITE : PANEL;
}

/** The boards of a rink: a kick plate, white, two stripes, a rail. */
const board = (b: number): VoxelColor =>
  b > 12
    ? VIOLET_LIGHT
    : b < 3
      ? VIOLET_DARK
      : b === 8 || b === 9
        ? ICE[1]
        : b === 6
          ? VIOLET
          : WHITE;

const STAND: StandLook = {
  parapet: (a, b) => (((a % 48) + 48) % 48 < 1 && b > 2 ? FROST : board(b)),
  step: [PANEL_SHADE, "#dbe7ef"],
  seat: [VIOLET, VIOLET_DARK],
  wall: { height: WALL_HEIGHT, cap: CAP, paint: hall },
};

const endWall = (): VoxelModel =>
  plainWall(WIDTH, STAND_DEPTH, {
    height: WALL_HEIGHT,
    cap: CAP,
    paint: (a, b) => (b < 15 ? board(b) : hall(a, b)),
  });

/** A snow crystal on a violet disc. */
function crystalSign(sheet: WallSheet, u: number, z: number, radius: number, out: number): void {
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
        return WHITE;
      }
      // Six arms, each ending in a knob: finer branches are lost at the distance of the game.
      const isArm = [0, 1, 2].some((arm) => {
        const turn = (arm * Math.PI) / 3 + Math.PI / 2;
        const along = Math.abs(x * Math.cos(turn) + y * Math.sin(turn));
        const aside = Math.abs(-x * Math.sin(turn) + y * Math.cos(turn));
        return aside < 1 && along < radius * 0.5;
      });
      const isKnob = Math.abs((((Math.atan2(x, y) * 3) / Math.PI + 6.5) % 1) - 0.5) < 0.28;
      return isArm || (isKnob && far > radius * 0.48 && far < radius * 0.74) ? WHITE : VIOLET;
    },
    out,
  );
}

/** Snow lying on a ledge, thicker in places. */
function snowLedge(sheet: WallSheet, u: number, z: number, width: number, out: number): void {
  sheet.rect(
    u,
    z,
    width,
    6,
    (a, b) => (b < 2.5 + Math.sin(a * 0.22 + u) * 1.2 + Math.sin(a * 0.5) * 0.7 ? SNOW[2] : null),
    out,
  );
}

/** The way in: glass doors under the crystal, tall windows on the snow. */
function doorWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(-31, 0, 62, 50, VIOLET_DARK, 3);
  sheet.rect(
    -26,
    0,
    52,
    45,
    (a, b) => {
      const isRail = a < 2 || a > 49 || Math.abs(a - 25.5) < 2 || b > 42;
      return isRail ? VIOLET_LIGHT : ((a % 26) + 45 - b) % 23 > 16 ? DAYLIGHT[1] : DAYLIGHT[0];
    },
    3,
  );
  snowLedge(sheet, -33, 50, 66, 5);
  crystalSign(sheet, 0, 51, 10, 7);
  for (const u of [-136, -88, 48, 96]) {
    sheet.window(u, 20, 40, 32, VIOLET, DAYLIGHT);
    snowLedge(sheet, u - 3, 18, 46, 4);
  }
  return model;
}

/** Behind the champion: a fall of water caught by the frost, in the mouth of an ice cave. */
function frozenWall(): VoxelModel {
  const model = endWall();
  const sheet = new WallSheet(model, 0);
  sheet.rect(
    -60,
    0,
    120,
    60,
    (a, b) => {
      const far = Math.hypot((a - 59.5) / 60, b / 59) + (grain(a >> 3, b >> 3, 2) - 0.5) * 0.08;
      return far > 1 ? null : far > 0.86 ? SNOW[2] : far > 0.76 ? SNOW[0] : "#3d6fa6";
    },
    3,
  );
  // Columns of ice side by side, each a little in front of the next one.
  for (let column = 0; column < 11; column++) {
    const u = -40 + column * 8;
    const top = Math.round(50 - ((u + 0.5) / 44) ** 2 * 22 - grain(column, 1, 3) * 4);
    const out = 4 + Math.round(grain(column, 5, 8) * 4);
    const foot = column % 3 === 1 ? 0 : Math.round(grain(column, 3, 2) * 16);
    sheet.rect(
      u - 4,
      foot,
      9,
      top - foot,
      (a, b) => {
        const half = Math.min(4.5, 1 + b * 0.35);
        if (Math.abs(a - 4) > half) {
          return null;
        }
        return a < 2 ? ICE[2] : a > 6 ? ICE[0] : (b + column * 5) % 17 < 2 ? ICE[2] : ICE[1];
      },
      out,
    );
  }
  for (const [u, half, height, seed] of [
    [-50, 11, 24, 4],
    [-33, 8, 12, 9],
    [50, 12, 20, 6],
    [34, 8, 14, 13],
  ] as const) {
    boulder(model, [u, -3], [half, 7, height], ICE, { seed, sides: 5, slope: 0.25, top: 1 });
  }
  for (const u of [-96, 74]) {
    sheet.rect(
      u,
      16,
      22,
      40,
      (a, b) => (b < 8 && Math.abs(a - 10.5) > b * 1.4 ? null : a < 2 || a > 19 ? WHITE : VIOLET),
      2,
    );
    sheet.rect(u - 1, 54, 24, 3, WHITE, 4);
    crystalSign(sheet, u + 11, 38, 8, 3);
  }
  for (const u of [-150, 114]) {
    sheet.window(u, 20, 36, 32, VIOLET, DAYLIGHT);
    snowLedge(sheet, u - 3, 18, 42, 4);
  }
  return model;
}

/** Spikes grown from the ice, leaning away from one another, snow at their feet. */
function spikes(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, tipX, tipY, height, radius] of [
    [0, 2, -1, 4, 36, 5.6],
    [-6, -3, -9, -5, 24, 4.4],
    [6, -4, 9, -6, 19, 4.2],
    [6, 6, 9, 8, 13, 3.4],
  ] as const) {
    for (let z = 0; z < height; z++) {
      const along = z / height;
      const reach = radius * (1 - along) ** 0.8;
      const [cx, cy] = [x + (tipX - x) * along, y + (tipY - y) * along];
      for (let u = Math.floor(-reach); u <= reach; u++) {
        for (let v = Math.floor(-reach); v <= reach; v++) {
          if (Math.abs(u) + Math.abs(v) * 0.6 <= reach && Math.abs(v) <= reach) {
            const tone = u < -reach * 0.25 ? ICE[2] : u > reach * 0.35 ? ICE[0] : ICE[1];
            model.set(Math.round(cx + u), Math.round(cy + v), z, tone);
          }
        }
      }
    }
  }
  drift(model, 11, 4);
  return model;
}

/** A low ring of snow around the foot of something. */
function drift(model: VoxelModel, radius: number, seed: number): void {
  for (let heap = 0; heap < 9; heap++) {
    const angle = (heap * 2 * Math.PI) / 9 + grain(heap, seed, 1) * 0.4;
    const size = 2.6 + grain(heap, seed, 2) * 1.8;
    const away = radius - size;
    blob(
      model,
      [Math.cos(angle) * away, Math.sin(angle) * away, 0],
      [size, size, size * 0.9],
      heap % 3 === 0 ? SNOW[1] : SNOW[2],
    );
  }
}

/** Blocks sawn out of the lake and stacked, a cushion of snow on them. */
function frostBlocks(): VoxelModel {
  const model = new VoxelModel();
  const cut = (
    [x0, y0, z0]: readonly [number, number, number],
    [x1, y1, z1]: readonly [number, number, number],
  ): void => {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) {
          const edges = [x === x0 || x === x1, y === y0 || y === y1, z === z1].filter(
            Boolean,
          ).length;
          // A band of light crosses each face.
          const isShine = (((x + y - z) % 15) + 15) % 15 < 3;
          const face = y === y0 || x === x0 ? ICE[1] : "#7fbce0";
          model.set(x, y, z, edges > 1 || isShine ? ICE[2] : face);
        }
      }
    }
  };
  cut([-11, -9, 0], [0, 8, 10]);
  cut([1, -9, 0], [10, 8, 10]);
  cut([-8, -7, 11], [6, 6, 21]);
  for (const [x, y, size] of [
    [-3, 1, 6],
    [2, -1, 5],
    [-5, -3, 4],
  ] as const) {
    blob(model, [x, y, 22], [size, size * 0.8, 2.6], SNOW[2]);
  }
  blob(model, [9, 4, 11], [3, 4, 2], SNOW[2]);
  blob(model, [-10, -5, 11], [2.4, 4, 1.8], SNOW[2]);
  return model;
}

/** A slab broken off, lying low: one leans on it or shoots over. */
function brokenSlab(): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [-3, 1], [8.5, 8, 11], ICE, { seed: 12, sides: 5, slope: 0.2, top: 1 });
  boulder(model, [7, -4], [4.5, 5, 7], ICE, { seed: 3, sides: 5, slope: 0.2, top: 1 });
  blob(model, [-4, 2, 10.5], [5, 4, 1.6], SNOW[2]);
  drift(model, 11, 7);
  return model;
}

/** Two balls, a scarf, a carrot: somebody waited a long time for his turn. */
function snowman(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 0, 7], [9, 9, 8], SNOW[2]);
  blob(model, [0, 0, 20], [6.6, 6.6, 6.4], SNOW[2]);
  model.paint((x, y, z) => {
    const isSnow = model.colorAt(x, y, z) === SNOW[2];
    return isSnow && x + z * 0.5 - y * 0.2 < (z > 14 ? 5 : -2) - 3 && z < 24 ? SNOW[1] : null;
  });
  blob(model, [0, 0, 14.5], [6.6, 6.6, 1.8], WOOL, 3);
  model.box([2, -8, 7], [4, -7, 14], WOOL);
  model.box([2, -8, 9], [4, -8, 9], WHITE);
  for (const x of [-3, 2]) {
    model.box([x, -7, 21], [x + 1, -6, 22], INK);
  }
  limb(model, [0, -6, 19], [0, -11, 19], 1.3, 0.6, "#f08a3c");
  for (const z of [5, 9]) {
    model.box([-1, -9, z], [0, -8, z + 1], INK);
  }
  for (const side of [-1, 1]) {
    limb(model, [side * 7, 0, 10], [side * 12, -1, 16], 0.8, 0.7, "#7a5a48");
  }
  blob(model, [0, 0, 26], [5.4, 5.4, 2.6], VIOLET);
  blob(model, [0, 0, 25], [6.2, 6.2, 1.2], WHITE, 3);
  blob(model, [0, 0, 29.5], [1.9, 1.9, 1.9], WHITE);
  return model;
}

/** Fresh snow on a drift, hollowed a little by the wind. A faint edge tells its cell, since it hides the grid. */
function snowCover(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -12; x < 12; x++) {
    for (let y = -12; y < 12; y++) {
      const [u, v] = [x + 0.5, y + 0.5];
      const isHollow = Math.hypot((u - 3) / 6, (v + 4) / 2.4) < 1;
      const isSecond = Math.hypot((u + 5) / 4.5, (v - 5) / 1.9) < 1;
      const isEdge = x === -12 || y === -12;
      model.set(x, y, 0, isHollow || isSecond || isEdge ? "#dbe9f4" : "#f3f8fc");
    }
  }
  return model;
}

const own = (id: string, name: string, height: number, build: () => VoxelModel): Prop => ({
  id: `arene-glace-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
  ...(height === 0 ? { stand: "on" as const } : {}),
});

export const sheet: MapSheet = {
  id: "arene-glace",
  isShipped: true,
  name: "Arène Glace",
  region: "Lieux communs",
  place: "Les Arènes de type Glace de toutes les régions.",
  intent:
    "Une patinoire au milieu, ouverte et rapide, où un coup qui repousse envoie glisser jusqu'au premier bloc. L'îlot de neige du centre et les congères le long des gradins tiennent bon, mais la neige ralentit ; les allées de dalle sont sûres et longues.",
  cast: [
    ["pikachu", 6, 4, 0, "south"],
    ["charmander", 2, 4, 0, "south"],
    ["bulbasaur", 9, 3, 0, "south"],
    ["lapras", 7, 10, 1, "north"],
    ["jynx", 7, 7, 1, "north"],
    ["cloyster", 11, 11, 1, "north"],
  ],
  draw: () => ({
    margin: 2,
    around: () => ({ block: "packed-snow", halves: 2 }),
    // C: the alleys. i: the rink. s: the drifts and the island.
    grounds: halfTurn([
      "CCCCCCCCCCCCCC",
      "CCCCCCCCCCCCCC",
      "sCCCCCCCCCCCCs",
      "ssCCiiiiiiCCss",
      "ssCiiiiiiiiCCs",
      "ssCiiiiiiiiCCs",
      "sCCiiiiiiiiCCs",
      "CCCiiissiiiCCC",
    ]),
    heights: halfTurn([
      "22222222222222",
      "22222222222222",
      "32222222222223",
      "43222222222234",
      "54222222222223",
      "54222222222223",
      "32222222222223",
      "22222233222222",
    ]),
    objects: halfTurn([
      "..............",
      "m............m",
      "n............n",
      "nn.b.....t..nn",
      "gn...t.......n",
      "nn.......b...n",
      "n..t.........n",
      "......gn......",
    ]),
    legend: {
      b: { prop: own("blocs", "Blocs de givre", 1, frostBlocks) },
      t: { prop: own("dalle", "Glace brisée", 0.5, brokenSlab) },
      g: { prop: own("pointes", "Pointes de glace", 1.5, spikes) },
      n: { prop: own("neige", "Neige fraîche", 0, snowCover) },
      m: { prop: own("bonhomme", "Bonhomme de neige", 1, snowman) },
    },
    walls: roomWalls("arene-glace", 4, {
      "x-min": ["gradins-ouest", "Gradins ouest", () => stand(HEIGHT, STAND, 6)],
      "y-min": ["entree", "Entrée", doorWall],
      "x-max": ["gradins-est", "Gradins est", () => stand(HEIGHT, STAND, 15)],
      "y-max": ["cascade-gelee", "Cascade gelée", frozenWall],
    }),
    spawns: { 2: [rectangle(3, 0, 8, 2), rectangle(3, 14, 8, 2)] },
  }),
};
