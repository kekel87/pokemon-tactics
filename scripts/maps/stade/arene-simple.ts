import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { blob, grain, limb, type Prop, type Ramp } from "../../voxel-props/kit.js";
import {
  across,
  type Cells,
  type Ground,
  halfTurn,
  kit,
  type MapSheet,
  rectangle,
} from "../map-kit.js";

const CONCRETE: Ramp = ["#5d6479", "#7f879b", "#a3aab8"];
const STEEL: Ramp = ["#39404f", "#59657a", "#8c9bad"];
const RED: Ramp = ["#96313a", "#cf4a44", "#f07a5c"];
const BLUE: Ramp = ["#2b4a8a", "#3f72bd", "#6ba2de"];
const GOLD: Ramp = ["#a86f2a", "#e0a63c", "#ffd97a"];
const CREAM: VoxelColor = "#ece3cc";
const INK: VoxelColor = "#2f3242";
const SKINS: readonly VoxelColor[] = ["#f0c49a", "#d99e6e", "#a86c48", "#f4d2ae"];
const HAIRS: readonly VoxelColor[] = ["#4a3228", "#2f3242", "#c98a3c", "#8a4a32", "#6b7fb0"];
const SHIRTS: readonly VoxelColor[] = ["#e8b23c", "#5da35a", "#cfd6e0", "#a266b4", "#e0784a"];

const pick = (from: readonly VoxelColor[], by: number): VoxelColor =>
  from[Math.floor(by * from.length)] ?? CREAM;

/** Somebody on a seat: a shirt, a head, hair, and now and then both arms up. */
function spectator(model: VoxelModel, x: number, y: number, z: number, seed: number, team: Ramp) {
  const shirt = grain(x, z, seed) < 0.5 ? team[2] : pick(SHIRTS, grain(z, x, seed));
  const skin = pick(SKINS, grain(x, seed, z));
  model.box([x - 3, y - 2, z], [x + 2, y + 1, z + 5], shirt);
  model.box([x - 2, y - 2, z + 6], [x + 1, y + 1, z + 9], skin);
  const hair = pick(HAIRS, grain(seed, x, z));
  model.box([x - 2, y - 1, z + 9], [x + 1, y + 2, z + 11], hair);
  model.box([x - 2, y + 1, z + 7], [x + 1, y + 2, z + 9], hair);
  if (grain(z, seed, x) < 0.3) {
    for (const arm of [x - 4, x + 3]) {
      model.box([arm, y - 1, z + 3], [arm, y, z + 10], shirt);
      model.box([arm, y - 1, z + 11], [arm, y, z + 12], skin);
    }
  }
}

const TIERS = 4;
const TIER_DEPTH = 17;
const TIER_RISE = 13;

/** Three cells of terraces: a painted wall towards the court, four rows of seats, a crowd. */
function stand(team: Ramp, seed: number): VoxelModel {
  const model = new VoxelModel();
  for (let tier = 0; tier < TIERS; tier++) {
    const front = -36 + tier * TIER_DEPTH;
    const top = 15 + tier * TIER_RISE;
    model.box([-36, front, 0], [35, 35, top], CONCRETE[1]);
    model.box([-36, front, top], [35, front + 4, top], CONCRETE[2]);
    model.box([-36, front, top - 3], [35, front, top - 1], CONCRETE[0]);
    // A bench over the whole width, but for the stairs.
    model.box([-36, front + 9, top + 1], [35, front + 14, top + 3], team[1]);
    model.box([-36, front + 13, top + 4], [35, front + 14, top + 7], team[0]);
    model.box([-4, front + 5, top + 1], [3, front + 16, top + 7], CONCRETE[1]);
    for (let step = 0; step < 3; step++) {
      model.box(
        [-4, front + 5 + step * 4, top + 1],
        [3, front + 16, top + 3 + step * 4],
        CONCRETE[2],
      );
    }
    for (let seat = 0; seat < 8; seat++) {
      const x = -31 + seat * 8 + (seat > 3 ? 7 : 0);
      if (grain(seat, tier, seed) < 0.78) {
        spectator(model, x, front + 10, top + 4, seed, team);
      }
    }
  }
  model.box([-36, -36, 0], [35, -36, 2], INK);
  model.box([-36, -36, 3], [35, -36, 11], team[1]);
  model.box([-36, -36, 6], [35, -36, 8], CREAM);
  const crown = 15 + (TIERS - 1) * TIER_RISE;
  model.box([-36, 34, crown], [35, 35, crown + 13], team[0]);
  model.box([-36, 33, crown + 14], [35, 35, crown + 15], GOLD[1]);
  return model;
}

/** The ball of the League, drawn flat: `put` receives every point of a disc of this radius. */
function badge(radius: number, put: (u: number, v: number, color: VoxelColor) => void): void {
  for (let u = -radius; u < radius; u++) {
    for (let v = -radius; v < radius; v++) {
      const far = Math.hypot(u + 0.5, v + 0.5);
      if (far > radius) {
        continue;
      }
      const isLine = far > radius - 1.6 || Math.abs(v + 0.5) < radius * 0.14;
      const heart = radius * 0.32;
      const color =
        far < heart - 1.4 ? CREAM : far < heart || isLine ? INK : v >= 0 ? RED[1] : CREAM;
      put(u, v, color);
    }
  }
}

/** Two masts and a long pennant with the ball of the League. */
function banner(team: Ramp): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -5, 0], [9, 4, 5], CONCRETE[0]);
  model.box([-9, -4, 6], [8, 3, 7], CONCRETE[2]);
  for (const x of [-9, 8]) {
    model.box([x - 1, -1, 8], [x, 0, 104], STEEL[1]);
    blob(model, [x, 0, 107], [2.4, 2.4, 2.4], GOLD[1]);
  }
  model.box([-10, -1, 100], [8, 0, 101], STEEL[2]);
  for (let x = -7; x <= 6; x++) {
    const tail = 30 + Math.round(Math.abs(x + 0.5) * 1.4);
    for (let z = tail; z < 100; z++) {
      const isHem = x === -7 || x === 6 || z < tail + 3 || z > 96;
      const wave = z % 24 < 12 ? team[1] : team[0];
      model.box([x, -1, z], [x, 0, z], isHem ? GOLD[2] : wave);
    }
  }
  for (const y of [-2, 1]) {
    badge(6, (u, v, color) => model.set(u, y, 74 + v, color));
  }
  return model;
}

/** A lattice mast, six cubes high, two rows of lamps aimed at the court. */
function mast(): VoxelModel {
  const model = new VoxelModel();
  model.box([-13, -13, 0], [12, 12, 8], CONCRETE[0]);
  model.box([-12, -12, 9], [11, 11, 10], CONCRETE[2]);
  const top = 122;
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    limb(model, [x * 8, y * 8, 10], [x * 4, y * 4, top], 1.5, 1.5, STEEL[1]);
  }
  for (let part = 0; part < 7; part++) {
    const [low, high] = [12 + part * 16, 12 + (part + 1) * 16];
    const [wide, narrow] = [8 - part * 0.57, 8 - (part + 1) * 0.57];
    const way = part % 2 === 0 ? 1 : -1;
    for (const side of [-1, 1]) {
      limb(
        model,
        [-wide * way, side * wide, low],
        [narrow * way, side * narrow, high],
        0.8,
        0.8,
        STEEL[2],
      );
      limb(
        model,
        [side * wide, wide * way, low],
        [side * narrow, -narrow * way, high],
        0.8,
        0.8,
        STEEL[2],
      );
    }
  }
  model.box([-22, -4, top], [21, 3, top + 26], STEEL[0]);
  model.box([-22, 4, top + 2], [21, 5, top + 24], STEEL[1]);
  for (let row = 0; row < 2; row++) {
    for (let lamp = 0; lamp < 4; lamp++) {
      const [x, z] = [-16.5 + lamp * 11, top + 6.5 + row * 13];
      blob(model, [x, -4.5, z], [4.8, 2, 4.8], GOLD[1], 2.6);
      blob(model, [x, -5.6, z], [3.6, 1.6, 3.6], "#fff0b0", 2.6);
    }
  }
  return model;
}

/** The big screen: the ball of the League between the two sides. */
function scoreboard(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-40, 36]) {
    model.box([x, -3, 0], [x + 3, 2, 70], STEEL[1]);
    model.box([x - 2, -6, 0], [x + 5, 5, 5], CONCRETE[0]);
  }
  model.box([-56, -6, 70], [55, 5, 128], STEEL[0]);
  model.box([-56, -7, 126], [55, 6, 129], GOLD[1]);
  model.box([-56, -7, 68], [55, 6, 70], GOLD[0]);
  model.box([-52, -7, 74], [51, -7, 122], "#1f2740");
  model.box([-52, 6, 74], [51, 6, 122], CONCRETE[1]);
  for (const [from, to, tones] of [
    [-50, -20, BLUE],
    [19, 49, RED],
  ] as const) {
    model.box([from, -7, 76], [to, -7, 120], tones[0]);
    for (let bar = 0; bar < 6; bar++) {
      const z = 81 + bar * 6;
      const long = 12 + Math.round(grain(bar, from, 3) * 14);
      model.box([from + 3, -8, z], [from + 3 + long, -8, z + 2], tones[2]);
    }
  }
  badge(17, (u, v, color) => model.set(u, -8, 98 + v, color));
  badge(17, (u, v, color) => model.set(-u - 1, 7, 98 + v, color));
  return model;
}

/** The way in: two pillars, a dark tunnel, a lintel with the colours of the side. */
function gate(team: Ramp): VoxelModel {
  const model = new VoxelModel();
  model.box([-36, -20, 0], [35, 35, 58], CONCRETE[1]);
  model.box([-36, -20, 58], [35, 35, 60], CONCRETE[2]);
  // The colours go all the way round: the back is seen as often as the front.
  model.box([-36, -20, 42], [35, 35, 56], team[1]);
  model.box([-36, -20, 41], [35, 35, 42], GOLD[1]);
  model.box([-36, -20, 56], [35, 35, 57], GOLD[1]);
  for (let pillar = -36; pillar <= 28; pillar += 16) {
    model.box([pillar, 36, 0], [pillar + 7, 37, 40], CONCRETE[2]);
  }
  model.box([-10, 36, 0], [9, 36, 32], team[0]);
  model.box([-36, -22, 42], [35, -21, 56], team[1]);
  model.box([-36, -23, 55], [35, -21, 57], GOLD[1]);
  model.box([-36, -23, 41], [35, -21, 43], GOLD[1]);
  for (let x = -16; x < 16; x++) {
    const arch = 36 - Math.round((Math.abs(x + 0.5) / 16) ** 3 * 10);
    for (let z = 0; z <= arch; z++) {
      for (let y = -20; y < 12; y++) {
        model.remove(x, y, z);
      }
      model.set(x, 12, z, "#232738");
    }
    model.box([x, -20, 0], [x, 11, 0], x === -16 || x === 15 ? GOLD[0] : team[0]);
  }
  for (const x of [-30, 22]) {
    model.box([x, -26, 0], [x + 7, -21, 40], CONCRETE[2]);
    model.box([x - 1, -27, 0], [x + 8, -21, 5], CONCRETE[0]);
    model.box([x - 1, -27, 38], [x + 8, -21, 41], GOLD[1]);
  }
  badge(9, (u, v, color) => model.set(u, -24, 50 + v, color));
  badge(9, (u, v, color) => model.set(u, -23, 50 + v, color));
  badge(9, (u, v, color) => model.set(u, 36, 50 + v, color));
  return model;
}

/** A stone tub of flowers, low enough to see over. */
function planter(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 9], CONCRETE[1]);
  model.box([-11, -11, 8], [10, 10, 9], CONCRETE[2]);
  model.box([-11, -11, 0], [10, 10, 1], CONCRETE[0]);
  for (let bush = 0; bush < 9; bush++) {
    const [x, y] = [(bush % 3) * 6 - 6, Math.floor(bush / 3) * 6 - 6];
    blob(model, [x, y, 11], [4.6, 4.6, 3.6], bush % 2 === 0 ? "#3f8a48" : "#5fae4a");
    const petal = bush % 2 === 0 ? RED[2] : GOLD[2];
    model.box([x - 1, y - 1, 14], [x, y, 15], petal);
    model.box([x + 2, y + 1, 13], [x + 3, y + 2, 14], petal);
  }
  return model;
}

/** The chalk of the court: a ring around the middle and the line between the two halves. */
function courtLines(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -72; x < 72; x++) {
    for (let y = -72; y < 72; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      const isRing = far < 70 && far > 65.5;
      const isHeart = far < 22 && far > 18;
      const isLine = Math.abs(x + 0.5) < 2 && far >= 22 && far <= 66;
      if (isRing || isHeart || isLine) {
        model.set(x, y, 0, CREAM);
      }
    }
  }
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  more: Partial<Prop> = {},
): Prop => ({
  id: `arene-simple-${id}`,
  name,
  family: "Arène",
  note: "",
  footprint: [1, 1],
  height,
  build,
  ...more,
});

const LINES = own("lignes", "Lignes du terrain", 0, courtLines, { footprint: [6, 6], stand: "on" });
const PLANTER = own("bac", "Bac à fleurs", 0.5, planter);
const MAST = own("mat", "Projecteurs", 6, mast);
const SCREEN = own("ecran", "Grand écran", 5, scoreboard);
const RED_STAND = own("tribune-rouge", "Tribune rouge", 3, () => stand(RED, 4));
const BLUE_STAND = own("tribune-bleue", "Tribune bleue", 3, () => stand(BLUE, 9));
const RED_BANNER = own("banniere-rouge", "Bannière rouge", 4, () => banner(RED));
const BLUE_BANNER = own("banniere-bleue", "Bannière bleue", 4, () => banner(BLUE));
const RED_GATE = own("porte-rouge", "Entrée rouge", 2.5, () => gate(RED));
const BLUE_GATE = own("porte-bleue", "Entrée bleue", 2.5, () => gate(BLUE));

const WIDTH = 18;
const HEIGHT = 14;
const facing = (cells: Cells): Cells[] => [cells, across(cells, WIDTH, HEIGHT)];

function around(_x: number, _y: number, distance: number): Ground {
  return { block: distance < 2.3 ? "paving" : "brick", halves: 2 };
}

/** Both long sides, then both ends, each with its gate in the middle. */
const STANDS = [2, 5, 8, 11, 14, 17].flatMap((x, index) => {
  const prop = index < 3 ? BLUE_STAND : RED_STAND;
  return [
    { prop, x: x - 1, y: -4, turns: 0 },
    { prop, x: x - 1, y: HEIGHT + 3, turns: 2 },
  ];
});
const ENDS = [0.5, 3.5, 9.5, 12.5].flatMap((y) => [
  { prop: BLUE_STAND, x: -4, y, turns: 1 },
  { prop: RED_STAND, x: WIDTH + 3, y, turns: 3 },
]);

export const sheet: MapSheet = {
  id: "arene-simple",
  name: "Arène Simple",
  place: "Stade de Combat",
  intent:
    "Un court de stade tout plat devant des tribunes pleines : rien à comprendre avant de jouer. Huit bacs à fleurs bas donnent juste de quoi se cacher d'un tir et apprendre à se placer.",
  replaces: "simple-arena",
  cast: [
    ["pikachu", 3, 6, 0, "east"],
    ["squirtle", 5, 8, 0, "east"],
    ["bulbasaur", 2, 9, 0, "east"],
    ["charmander", 14, 7, 1, "west"],
    ["eevee", 12, 5, 1, "west"],
    ["snorlax", 15, 4, 1, "west"],
  ],
  draw: () => ({
    margin: 6,
    around,
    heights: Array.from({ length: HEIGHT }, () => "2".repeat(WIDTH)),
    grounds: halfTurn([
      "  vvvvvvvvvvvvvv  ",
      " vvvvvvvvvvvvvvvv ",
      "vvggggggggggggggvv",
      "vvggggggggggggggvv",
      "vvggggppppppggggvv",
      "vvgggppppppppgggvv",
      "vvgggppppppppgggvv",
    ]),
    // Written whole: the lines, six cells wide, start from their lower left cell.
    objects: [
      "..................",
      "..................",
      "..................",
      "....b...bb...b....",
      "..................",
      "..................",
      "..................",
      "..................",
      "..................",
      "......l...........",
      "....b...bb...b....",
      "..................",
      "..................",
      "..................",
    ],
    legend: { b: { prop: PLANTER }, l: { prop: LINES } },
    scenery: [
      ...STANDS,
      ...ENDS,
      { prop: BLUE_GATE, x: -5, y: 6.5, turns: 1 },
      { prop: RED_GATE, x: WIDTH + 4, y: 6.5, turns: 3 },
      { prop: SCREEN, x: 8, y: -6, turns: 0 },
      { prop: SCREEN, x: 9, y: HEIGHT + 5, turns: 2 },
      { prop: MAST, x: -4, y: -4, turns: 0 },
      { prop: MAST, x: WIDTH + 3, y: -4, turns: 0 },
      { prop: MAST, x: -4, y: HEIGHT + 3, turns: 2 },
      { prop: MAST, x: WIDTH + 3, y: HEIGHT + 3, turns: 2 },
      ...[-1, HEIGHT].flatMap((y) => [
        { prop: BLUE_BANNER, x: -1, y },
        { prop: RED_BANNER, x: WIDTH, y },
      ]),
      ...[-1, HEIGHT].flatMap((y) =>
        [4, 13].map((x) => ({ prop: kit("projecteur"), x, y, turns: y < 0 ? 0 : 2 })),
      ),
    ],
    spawns: {
      2: facing(rectangle(0, 4, 2, 6)),
      3: [rectangle(7, 0, 4, 1), rectangle(1, 11, 2, 2), rectangle(15, 11, 2, 2)],
      4: [...facing(rectangle(2, 1, 3, 1)), ...facing(rectangle(13, 1, 3, 1))],
      6: [
        ...facing(rectangle(2, 0, 2, 1)),
        ...facing(rectangle(8, 0, 2, 1)),
        ...facing(rectangle(14, 0, 2, 1)),
      ],
      12: [
        rectangle(14, 10, 1, 1),
        rectangle(2, 10, 1, 1),
        rectangle(10, 6, 1, 1),
        rectangle(12, 13, 1, 1),
        rectangle(1, 6, 1, 1),
        rectangle(12, 2, 1, 1),
      ].flatMap(facing),
    },
  }),
};
