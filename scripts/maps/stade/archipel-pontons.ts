import { VoxelPart } from "../../../packages/view-core/src/voxel-parts.js";
import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { addFoam, afloat, partOf } from "../../voxel-parts.js";
import { blob, boulder, grain, limb, type Prop, type Ramp } from "../../voxel-props/kit.js";
import { bollard } from "../../voxel-props/piers.js";
import {
  across,
  type Cells,
  type Ground,
  halfTurn,
  isScattered,
  kit,
  type MapSheet,
  rectangle,
} from "../map-kit.js";
import { layPiers } from "../pier-kit.js";

const OAK: Ramp = ["#5a3826", "#8a5a38", "#b9824c"];
const TAR: Ramp = ["#33333f", "#4a4b58", "#686b78"];
const CLOTH: Ramp = ["#c9b893", "#e6d8b4", "#f2e8cc"];
const RED: Ramp = ["#96313a", "#cf4a44", "#f07a5c"];
const NAVY: Ramp = ["#26406e", "#35609c", "#5b90c8"];
const REEF: Ramp = ["#5f6474", "#858b99", "#b2b5b8"];
const ROPE: VoxelColor = "#d8c088";
const GOLD: Ramp = ["#a86f2a", "#e0a63c", "#ffd97a"];

/** A hull seen from any side: round at the bow, square at the stern, planks along it. */
function hull(
  model: VoxelModel,
  half: readonly [number, number],
  height: number,
  paint: (z: number, x: number) => VoxelColor,
): (x: number) => { readonly wide: number; readonly rim: number } {
  const [long, wide] = half;
  const shapeAt = (x: number) => {
    const along = (x + 0.5) / long;
    const pinch = along > 0 ? along ** 2.4 : Math.abs(along) ** 6 * 0.35;
    const lift = along > 0 ? along ** 2.5 * 0.45 : Math.abs(along) ** 3 * 0.38;
    return { wide: wide * (1 - pinch), rim: Math.round(height * (1 + lift)) };
  };
  for (let x = -long; x < long; x++) {
    const { wide: side, rim } = shapeAt(x);
    for (let z = 0; z <= rim; z++) {
      const at = side * (0.6 + 0.4 * Math.min(1, (z / height) ** 0.7));
      for (let y = Math.floor(-at); y < at; y++) {
        const isShell = Math.abs(y + 0.5) > at - 2.2 || x < -long + 2 || side < 5;
        if (isShell) {
          model.set(x, y, z, paint(z - rim, x));
        } else if (z === height - 6) {
          model.set(x, y, z, (y + 60) % 5 === 0 ? OAK[1] : OAK[2]);
        }
      }
    }
  }
  return shapeAt;
}

/** A square sail full of wind, two bands across it. */
function sail(
  model: VoxelModel,
  x: number,
  [bottom, top]: readonly [number, number],
  half: number,
  band: Ramp,
): void {
  for (let z = bottom; z <= top; z++) {
    const up = (z - bottom) / (top - bottom);
    const wide = Math.round(half * (1 - up * 0.18));
    for (let y = -wide; y < wide; y++) {
      const belly = Math.round(
        Math.sin(up * Math.PI) * 9 * Math.cos(((y + 0.5) / wide) * 1.25) + 2,
      );
      const isBand = up > 0.36 && up < 0.62;
      const isSeam = (y + 200) % 12 === 0;
      const tone = belly > 8 ? 2 : belly > 4 ? 1 : 0;
      model.box(
        [x + belly, y, z],
        [x + belly + 1, y, z],
        (isBand ? band : CLOTH)[isSeam ? 0 : tone],
      );
    }
  }
  for (const z of [bottom - 1, top + 1]) {
    limb(model, [x + 1, -half - 3, z], [x + 1, half + 2, z], 1.4, 1.4, OAK[0]);
  }
}

/** A two-master at anchor, seven cells long. */
function sailingShip(): VoxelModel {
  const model = new VoxelModel();
  const shapeAt = hull(model, [78, 25], 32, (z, x) =>
    z > -3
      ? GOLD[1]
      : z > -9
        ? NAVY[1]
        : z > -11
          ? CLOTH[1]
          : (z + 60) % 4 === 0
            ? OAK[0]
            : grain(x >> 4, z >> 2, 3) > 0.6
              ? OAK[2]
              : OAK[1],
  );
  // The cabin at the back, its windows lit.
  model.box([-76, -20, 26], [-42, 19, 50], OAK[1]);
  model.box([-78, -22, 51], [-40, 21, 53], OAK[2]);
  for (const y of [-14, -3, 8]) {
    model.box([-78, y, 36], [-77, y + 5, 44], GOLD[2]);
    model.box([-41, y, 36], [-41, y + 5, 44], GOLD[2]);
  }
  for (const side of [-22, 20]) {
    for (let x = -78; x <= -40; x += 6) {
      model.box([x, side, 54], [x + 1, side + 1, 60], CLOTH[0]);
    }
    model.box([-78, side, 61], [-40, side + 1, 62], GOLD[1]);
  }
  for (const [x, high] of [
    [-14, 150],
    [34, 132],
  ] as const) {
    limb(model, [x, 0, 24], [x, 0, high], 3, 1.6, OAK[1]);
    sail(model, x + 2, [52, 92], 27, RED);
    sail(model, x + 2, [98, 124 - (x > 0 ? 8 : 0)], 20, RED);
    model.box([x - 14, 0, high + 1], [x, 0, high + 8], RED[1]);
    model.box([x - 14, 0, high + 1], [x - 11, 0, high + 3], RED[2]);
    for (const side of [-1, 1]) {
      const { wide } = shapeAt(x - 8);
      limb(model, [x - 8, side * wide, 34], [x, side * 1.5, high - 26], 0.7, 0.7, ROPE);
    }
  }
  limb(model, [70, 0, 42], [104, 0, 58], 2.4, 1.3, OAK[1]);
  limb(model, [102, 0, 58], [34, 0, 126], 0.7, 0.7, ROPE);
  for (let step = 0; step < 34; step++) {
    // The jib, a triangle between the bowsprit and the first mast.
    const x = 96 - step * 1.4;
    const z = 60 + step * 1.45;
    model.box(
      [Math.round(x) - Math.round((34 - step) * 0.9), 0, Math.round(z)],
      [Math.round(x), 1, Math.round(z) + 1],
      step > 10 && step < 18 ? RED[1] : CLOTH[1],
    );
  }
  return model;
}

/** The light of the archipelago: a rock, a striped tower six cubes high, a keeper's house. */
function lighthouse(): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 0], [46, 42, 26], REEF, { seed: 12, sides: 9, slope: 0.45, top: 0.1 });
  boulder(model, [28, -26], [18, 16, 14], REEF, { seed: 5, sides: 6, slope: 0.4 });
  boulder(model, [-34, 20], [16, 18, 16], REEF, { seed: 9, sides: 6, slope: 0.4 });
  const top = 138;
  for (let z = 20; z < top; z++) {
    const radius = 15.5 - (z - 20) * 0.052;
    const stripe = Math.floor((z - 20) / 20) % 2 === 0 ? CLOTH : RED;
    for (let x = -16; x < 16; x++) {
      for (let y = -16; y < 16; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        if (far < radius && far > radius - 3) {
          model.set(
            x,
            y,
            z,
            stripe[(x - y) * 0.7 > radius * 0.55 ? 0 : (y - x) * 0.7 > radius * 0.5 ? 2 : 1],
          );
        }
      }
    }
  }
  const disc = (from: number, to: number, radius: number, color: VoxelColor): void => {
    for (let z = from; z <= to; z++) {
      blob(model, [0, 0, z + 0.5], [radius, radius, 0.6], color);
    }
  };
  disc(top, top + 3, 14, TAR[1]);
  for (let post = 0; post < 14; post++) {
    const angle = (post * Math.PI) / 7;
    const [x, y] = [
      Math.round(Math.cos(angle) * 12.5 - 0.5),
      Math.round(Math.sin(angle) * 12.5 - 0.5),
    ];
    model.box([x, y, top + 4], [x, y, top + 9], CLOTH[1]);
  }
  disc(top + 4, top + 19, 7.5, GOLD[2]);
  disc(top + 9, top + 14, 8, "#fff3c4");
  for (let bar = 0; bar < 8; bar++) {
    const angle = (bar * Math.PI) / 4;
    const [x, y] = [Math.round(Math.cos(angle) * 8 - 0.5), Math.round(Math.sin(angle) * 8 - 0.5)];
    model.box([x, y, top + 4], [x, y, top + 19], TAR[1]);
  }
  for (let z = 0; z < 12; z++) {
    disc(
      top + 20 + z,
      top + 20 + z,
      11 * (1 - (z / 13) ** 1.4) + 0.8,
      z < 2 ? RED[2] : z % 4 === 0 ? RED[0] : RED[1],
    );
  }
  for (const [z, y] of [
    [58, -14],
    [98, -12],
  ] as const) {
    model.box([-3, y - 1, z], [2, y + 1, z + 9], NAVY[0]);
    model.box([-2, y - 2, z + 1], [1, y - 1, z + 8], GOLD[2]);
  }
  model.box([-5, -18, 22], [4, -13, 42], OAK[0]);
  model.box([-4, -19, 22], [3, -18, 40], RED[1]);
  // The house leans on the tower.
  model.box([12, -14, 20], [37, 12, 40], CLOTH[1]);
  model.box([20, -15, 26], [27, -15, 34], NAVY[0]);
  model.box([21, -16, 27], [26, -15, 33], GOLD[2]);
  model.box([38, -4, 26], [38, 4, 34], GOLD[2]);
  for (let y = -17; y <= 15; y++) {
    const roof = 38 + Math.round((17 - Math.abs(y + 1)) * 0.95);
    model.box([10, y, roof - 3], [40, y, roof], Math.abs(y + 1) % 5 === 0 ? NAVY[0] : NAVY[1]);
    if (y >= -14 && y <= 12 && roof - 4 > 40) {
      model.box([12, y, 41], [37, y, roof - 4], CLOTH[1]);
    }
  }
  return model;
}

/** A fishing boat: a wheelhouse, a mast, nets hung to dry. */
function trawler(): VoxelModel {
  const model = new VoxelModel();
  hull(model, [38, 16], 17, (z) =>
    z > -2 ? CLOTH[1] : z > -8 ? RED[1] : z > -10 ? CLOTH[2] : NAVY[0],
  );
  model.box([-26, -9, 11], [-4, 8, 34], CLOTH[1]);
  model.box([-28, -11, 35], [-2, 10, 37], NAVY[1]);
  model.box([-4, -6, 23], [-3, 5, 30], NAVY[0]);
  for (const y of [-10, 9]) {
    model.box([-22, y, 23], [-9, y, 30], NAVY[0]);
  }
  limb(model, [6, 0, 10], [6, 0, 62], 1.8, 1.2, OAK[1]);
  limb(model, [6, 0, 54], [30, 0, 34], 1.1, 1, OAK[1]);
  for (let x = 9; x < 28; x++) {
    const high = 51 - Math.round((x - 6) * 0.83);
    for (let z = 20; z < high; z++) {
      if ((x + z) % 4 === 0 || (x - z + 80) % 4 === 0) {
        model.set(x, 0, z, "#7fae9a");
      }
    }
  }
  for (const x of [-20, 4, 22]) {
    for (const side of [-1, 1]) {
      blob(model, [x, side * 15.5, 9], [3.6, 1.8, 3.6], GOLD[1]);
    }
  }
  return model;
}

/** Rocks with their feet in the foam. */
function reef(seed: number): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [-4, 4], [16, 14, 40 + seed * 3], REEF, { seed, sides: 7, slope: 0.3, top: 0.4 });
  boulder(model, [13, -9], [11, 10, 20], REEF, { seed: seed + 4, sides: 6, slope: 0.35 });
  boulder(model, [-16, -13], [8, 8, 9], REEF, { seed: seed + 7, sides: 6, slope: 0.4 });
  model.paint((x, y, z) =>
    z < 3 && grain(x >> 2, y >> 2, seed) > 0.35 ? "#9ccfcf" : z < 6 ? REEF[0] : null,
  );
  return model;
}

/** The mast of the middle, thin enough to see past, its pennants in the wind. */
function flagMast(): VoxelModel {
  const model = new VoxelModel();
  model.box([-8, -8, 0], [7, 7, 5], OAK[0]);
  model.box([-7, -7, 6], [6, 6, 7], OAK[2]);
  limb(model, [0, 0, 8], [0, 0, 92], 2.4, 1.6, OAK[1]);
  blob(model, [0, 0, 94], [2.6, 2.6, 2.6], GOLD[1]);
  for (const [z, tones, long] of [
    [80, RED, 24],
    [68, CLOTH, 19],
    [56, NAVY, 15],
  ] as const) {
    for (let x = 2; x < long; x++) {
      const half = 5 * (1 - x / (long + 2));
      const wave = Math.round(Math.sin(x / 3.4) * 1.6);
      model.box(
        [x, wave, Math.round(z - half)],
        [x, wave, Math.round(z + half)],
        partOf(x % 8 < 4 ? tones[1] : tones[2], VoxelPart.Cloth),
      );
    }
  }
  for (const z of [12, 15, 18]) {
    blob(model, [0, 0, z], [3.4, 3.4, 1.2], ROPE);
  }
  return model;
}

/** Barrels, one lying down: just high enough to stop a shot. */
function barrels(): VoxelModel {
  const model = new VoxelModel();
  const cask = (x: number, y: number, high: number, radius: number): void => {
    for (let z = 0; z < high; z++) {
      const swell = radius * (0.82 + 0.18 * Math.sin((z / high) * Math.PI));
      const isHoop = z === 3 || z === high - 4 || z === high >> 1;
      blob(
        model,
        [x, y, z + 0.5],
        [swell, swell, 0.6],
        isHoop ? REEF[1] : z === high - 1 ? OAK[2] : z % 5 === 0 ? "#5c3040" : "#7d4048",
      );
    }
  };
  cask(-5, 4, 19, 6.4);
  cask(6, 5, 16, 5.4);
  for (let x = -8; x < 7; x++) {
    const radius = 4.8 + Math.sin(((x + 8) / 15) * Math.PI) * 0.9;
    const isHoop = x === -5 || x === 4;
    blob(
      model,
      [x + 0.5, -6, 5.5],
      [0.6, radius, radius],
      isHoop ? REEF[1] : x === -8 || x === 6 ? OAK[2] : "#5c3040",
    );
  }
  return model;
}

/** Lobster pots, two stacked and one apart, a buoy tied to them: same cover as the barrels. */
function lobsterPots(): VoxelModel {
  const model = new VoxelModel();
  const pot = (x0: number, y0: number, z0: number): void => {
    for (let x = 0; x < 13; x++) {
      for (let y = 0; y < 9; y++) {
        const top = 6 + Math.round(Math.sqrt(1 - ((y - 4) / 5) ** 2) * 2);
        for (let z = 0; z <= top; z++) {
          const isRib = x % 6 === 0;
          const isShell = x === 0 || x === 12 || y === 0 || y === 8 || z === top || z === 0;
          if (isShell) {
            const isFrame = isRib || z === 0;
            const isNet = (x + z) % 4 === 0;
            model.set(x0 + x, y0 + y, z0 + z, isFrame ? OAK[2] : isNet ? "#7fb3a0" : "#2f5a5c");
          }
        }
      }
    }
  };
  pot(-10, 0, 0);
  pot(-8, 0, 9);
  pot(-3, -11, 0);
  blob(model, [-7, -6, 3], [3.4, 3.4, 3.4], RED[1]);
  blob(model, [-7, -6, 5], [2.4, 2.4, 1.6], CLOTH[2]);
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  more: Partial<Prop> = {},
): Prop => ({
  id: `archipel-pontons-${id}`,
  name,
  family: "Port",
  note: "",
  footprint: [1, 1],
  height,
  build,
  ...more,
});

const SHIP = own("voilier", "Voilier", 6, () => afloat(sailingShip()));
const LIGHT = own("phare", "Phare", 6, () => addFoam(lighthouse()));
const TRAWLER = own("chalutier", "Chalutier", 2.5, () => afloat(trawler()));
const REEFS = [
  own("recif-1", "Récif", 2, () => addFoam(reef(2))),
  own("recif-2", "Récif", 2, () => addFoam(reef(5))),
] as const;
const MAST = own("mat", "Mât aux fanions", 4, flagMast);
const BARRELS = own("tonneaux", "Tonneaux", 1, barrels);
const POTS = own("casiers", "Casiers", 1, lobsterPots);
const MOORING = own("bitte", "Bitte d'amarrage", 0.5, bollard);

const WIDTH = 24;
const HEIGHT = 20;
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];

const PIECES = [
  { prop: SHIP, x: 8, y: -4, turns: 0 },
  { prop: LIGHT, x: WIDTH + 3, y: 2, turns: 1 },
  { prop: LIGHT, x: -4, y: HEIGHT - 2, turns: 3 },
  { prop: TRAWLER, x: -3, y: 8, turns: 1 },
  { prop: TRAWLER, x: WIDTH + 2, y: 11, turns: 3 },
  { prop: TRAWLER, x: 15, y: HEIGHT + 2, turns: 2 },
  { prop: kit("barque"), x: 18, y: -2, turns: 0 },
  { prop: kit("barque"), x: 6, y: HEIGHT + 1, turns: 2 },
  { prop: kit("bouee"), x: -2, y: 2 },
  { prop: kit("bouee"), x: 22, y: -3 },
  { prop: kit("bouee"), x: WIDTH + 1, y: 17 },
  { prop: kit("bouee"), x: 1, y: HEIGHT + 2 },
  { prop: kit("bouee"), x: WIDTH + 1, y: 6 },
];

function around(x: number, y: number, distance: number): Ground {
  const isClear = PIECES.every(
    (piece) => Math.hypot(piece.x - x, piece.y - y) > (piece.prop === SHIP ? 6 : 3.4),
  );
  const water = { block: "deep-water", halves: 2 };
  return isClear && distance > 2.5 && isScattered(x, y, 2, 8)
    ? { ...water, object: { prop: REEFS[(x + y) & 1] ?? REEFS[0], turns: Math.abs(x) % 4 } }
    : water;
}

export const sheet: MapSheet = {
  id: "archipel-pontons",
  isShipped: true,
  name: "Archipel des Pontons",
  place: "Stade de Combat",
  intent:
    "Des pontons de toutes tailles et de toutes hauteurs, reliés par des passerelles larges d'une case : l'eau profonde est partout et chaque chute met K.O. Le ponton rond du milieu domine quatre passages ; le tour par les bords est plus long, mais personne ne t'y attend.",
  replaces: "naval-arena",
  cast: [
    ["machamp", 8, 1, 1, "south"],
    ["poliwrath", 19, 5, 1, "south"],
    ["gyarados", 7, 5, 1, "south"],
    ["pikachu", 15, 18, 0, "north"],
    ["blastoise", 11, 11, 0, "north"],
    ["pidgeot", 4, 14, 0, "north"],
  ],
  draw: () =>
    layPiers(
      {
        margin: 7,
        around,
        // B: a pontoon of old boards. D: a gangway, one cell wide.
        grounds: halfTurn([
          "WWWWWBBBBBBBBBWWWWWWWWWW",
          "WWWDDBBBBBBBBBDDDDDDWWWW",
          "WWWDWBBBBBBBBBWWWWWDWWWW",
          "WWWDWWWWWWWDWWWWWWBBBBWW",
          "WWWDWWWWWWWDDDBBWWBBBBWW",
          "WBBBWWWWWWWDWWBBDDBBBBWW",
          "WBBBWWWWWWWDWWWWWWBBBBWW",
          "WBBBBBWWWWBBBBWWWWWWDWWW",
          "WBBBBBDDDBBBBBBWWWWWDWWW",
          "WWWDWWWWWBBBBBBWWWWWDWWW",
        ]),
        heights: halfTurn([
          "222223333333332222222222",
          "222333333333333333332222",
          "222323333333332222242222",
          "222322222223222222555522",
          "222322222223333322555522",
          "244422222224223334555522",
          "244422222225222222555522",
          "244444222266662222224222",
          "244444445666666222224222",
          "222422222666666222224222",
        ]),
        objects: halfTurn([
          ".....m...t...m..........",
          "........................",
          ".......p................",
          ".....................m..",
          "...............m...p....",
          ".m......................",
          "...t..............t..m..",
          "........................",
          ".p..........t...........",
          "..........M.............",
        ]),
        legend: {
          M: { prop: MAST },
          t: { prop: BARRELS },
          p: { prop: POTS },
          m: { prop: MOORING },
        },
        scenery: PIECES,
        spawns: {
          2: facing(rectangle(6, 1, 6, 1)),
          3: [rectangle(8, 1, 4, 1), rectangle(20, 11, 2, 2), rectangle(2, 14, 2, 2)],
          4: [...facing(rectangle(2, 6, 1, 3)), ...facing(rectangle(15, 17, 1, 3))],
          6: [
            ...facing(rectangle(19, 5, 2, 1)),
            ...facing(rectangle(18, 18, 2, 1)),
            ...facing(rectangle(21, 13, 2, 1)),
          ],
          12: [
            rectangle(4, 18, 1, 1),
            rectangle(10, 18, 1, 1),
            rectangle(15, 19, 1, 1),
            rectangle(20, 9, 1, 1),
            rectangle(2, 6, 1, 1),
            rectangle(13, 8, 1, 1),
          ].flatMap(facing),
        },
      },
      { B: "clair", D: "sombre" },
    ),
};
