import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { addFoam, afloat } from "../../../voxel-parts.js";
import { blob, boulder, grain, limb, type Prop, type Ramp } from "../../../voxel-props/kit.js";
import { bollard } from "../../../voxel-props/piers.js";
import { type Ground, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { layPiers } from "../../pier-kit.js";
import {
  BLUE_TILES,
  backHouse,
  backRow,
  FISH_SHOP,
  GREEN_TILES,
  OCHRE_TILES,
  RED_TILES,
  SHED_DEPTH,
  streetSides,
  type Tones,
} from "../../street-kit.js";

const [WIDTH, HEIGHT] = [22, 16];
/** Rows of quay; the sea starts after them. */
const QUAY = 5;
const WHITE = "#fff7e6";
const WOOD: Ramp = ["#8a5636", "#c98a52", "#e3ad72"];
const REEF: Ramp = ["#5f6474", "#858b99", "#b2b5b8"];
const PALE = ["#f7f3ea", "#dcdcd8"] as const;
const SKY = ["#cfe4ea", "#a9c6d0"] as const;

/** A sailing boat, its bow towards the right. */
function sailingBoat(half: number, [dark, base, light]: Tones, cloth: VoxelColor): VoxelModel {
  const model = new VoxelModel();
  for (let x = -half; x <= half; x++) {
    const taper = 1 - Math.max(0, (Math.abs(x) - half * 0.45) / (half * 0.55)) ** 2;
    const beam = Math.round(half * 0.3 * Math.max(0.12, taper));
    const rise = Math.round(4 * (Math.abs(x) / half) ** 3);
    for (let y = -beam; y <= beam; y++) {
      const isRim = Math.abs(y) > beam - 2 || Math.abs(x) > half - 2;
      const top = isRim ? 11 + rise : 6;
      for (let z = 0; z <= top; z++) {
        const shell = z === top ? light : z < 3 ? dark : z > top - 3 ? WHITE : base;
        model.set(x, y, z, isRim ? shell : (x + half) % 8 === 0 ? WOOD[0] : WOOD[1]);
      }
    }
  }
  for (const bench of [-half * 0.55, half * 0.5]) {
    const x = Math.round(bench);
    model.box([x - 3, -8, 7], [x + 2, 8, 9], WOOD[2]);
  }
  const tall = half * 2 + 10;
  model.box([-1, -1, 6], [1, 1, tall + 8], WOOD[0]);
  model.box([-half + 6, -1, 17], [-2, 0, 18], WOOD[0]);
  for (let z = 20; z < tall; z++) {
    const up = (z - 20) / (tall - 20);
    const reach = Math.round((half - 8) * (1 - up ** 1.3));
    const bulge = Math.round(3 * Math.sin(up * Math.PI));
    model.box([-2 - reach, -bulge - 1, z], [-2, -bulge, z], z % 22 < 5 ? base : cloth);
    const jib = Math.round((half - 8) * (1 - up * 1.25));
    if (jib > 0) {
      model.box([3, -bulge, z], [3 + jib, -bulge, z], "#f3ead6");
    }
  }
  model.box([-10, 0, tall + 3], [-2, 0, tall + 7], "#e2403a");
  return model;
}

/** The light at the end of the breakwater. */
function lighthouse(): VoxelModel {
  const model = new VoxelModel();
  boulder(model, [0, 0], [40, 38, 22], REEF, { seed: 12, sides: 9, slope: 0.45, top: 0.1 });
  boulder(model, [26, -22], [16, 15, 12], REEF, { seed: 5, sides: 6, slope: 0.4 });
  const disc = (z: number, radius: number, color: VoxelColor): void =>
    blob(model, [0, 0, z + 0.5], [radius, radius, 0.6], color);
  for (let z = 16; z < 112; z++) {
    const isRed = Math.floor((z - 16) / 24) % 2 === 1;
    disc(z, 15 - (z - 16) * 0.05, isRed ? "#d6504a" : "#f2ead8");
  }
  for (let z = 112; z < 115; z++) {
    disc(z, 14, "#3b4252");
  }
  for (let z = 115; z < 128; z++) {
    disc(z, 7.5, z % 4 === 0 ? "#e0a63c" : "#ffe9a0");
  }
  for (let post = 0; post < 12; post++) {
    const angle = (post * Math.PI) / 6;
    const [x, y] = [Math.round(Math.cos(angle) * 12), Math.round(Math.sin(angle) * 12)];
    model.box([x, y, 115], [x, y, 120], "#59606e");
  }
  for (let z = 128; z < 138; z++) {
    disc(z, 10 - (z - 128) * 0.95, "#a8363a");
  }
  model.box([-4, -15, 18], [3, -12, 32], "#35588f");
  return model;
}

/** Two posts and a net drying between them, floats along the bottom, two cells. */
function dryingNet(): VoxelModel {
  const model = new VoxelModel();
  for (const x of [-20, 18]) {
    model.box([x, -1, 0], [x + 2, 1, 27], WOOD[0]);
    limb(model, [x + 1, 0, 1], [x + 1, 8, 1], 1.4, 1.2, WOOD[0]);
    limb(model, [x + 1, 8, 1], [x + 1, 1, 16], 1, 1, WOOD[0]);
  }
  model.box([-22, 0, 25], [22, 1, 26], WOOD[1]);
  for (let x = -17; x <= 17; x++) {
    const sag = Math.round(5 + 3 * Math.cos((x / 17) * Math.PI));
    for (let z = sag; z < 25; z++) {
      const isKnot = (x + z + 60) % 5 === 0 || (x - z + 60) % 5 === 0;
      if (isKnot) {
        model.set(x, 0, z, "#4f9c98");
      }
    }
    if ((x + 17) % 7 === 0) {
      blob(model, [x + 0.5, 0, sag], [2.2, 2.2, 2.2], x % 2 === 0 ? "#ef7d5a" : "#f2c14e");
    }
  }
  return model;
}

/** Nets, a crate of fish and a barrel, one cell. */
function catchOfTheDay(): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -8, 0], [3, 2, 7], "#c98a52");
  model.box([-9, -7, 7], [2, 1, 7], "#dff6ff");
  for (const [x, y, tone] of [
    [-8, -6, "#7fa6c8"],
    [-4, -3, "#e8866a"],
    [0, -6, "#9fb8cc"],
  ] as const) {
    model.box([x, y, 7], [x + 2, y + 3, 9], tone);
    model.box([x, y + 4, 8], [x + 2, y + 4, 9], WHITE);
  }
  for (let z = 0; z < 15; z++) {
    const belly = 4.6 + Math.sin((z / 14) * Math.PI) * 1.2;
    for (let x = -6; x <= 6; x++) {
      for (let y = -6; y <= 6; y++) {
        if (Math.hypot(x, y) < belly) {
          model.set(
            x + 6,
            y + 5,
            z,
            z === 3 || z === 11 ? "#59606e" : z === 14 ? "#c98a52" : "#9a6238",
          );
        }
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
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `port-poivressel-${id}`,
  name,
  family: "Port",
  note: "",
  footprint,
  height,
  build,
});

const RED_BOAT = own("voilier-rouge", "Voilier rouge", 4, () =>
  afloat(sailingBoat(38, RED_TILES, WHITE)),
);
const BLUE_BOAT = own("voilier-bleu", "Voilier bleu", 5, () =>
  afloat(sailingBoat(50, BLUE_TILES, "#ffe0a0")),
);
const GREEN_BOAT = own("voilier-vert", "Voilier vert", 4, () =>
  afloat(sailingBoat(42, GREEN_TILES, WHITE)),
);

const ID = "port-poivressel";
const [RED_HOUSE, BLUE_HOUSE, GREEN_HOUSE] = [
  backHouse(ID, "rouge", {
    roof: RED_TILES,
    plaster: PALE,
    storeys: 2,
    door: 36,
    doorColor: "#35588f",
    windows: [12, 66],
  }),
  backHouse(ID, "bleue", {
    roof: BLUE_TILES,
    plaster: SKY,
    storeys: 2,
    door: 14,
    doorColor: "#d6504a",
    windows: [58],
    chimney: 66,
  }),
  backHouse(ID, "verte", {
    roof: GREEN_TILES,
    plaster: PALE,
    door: 56,
    doorColor: "#4f83bb",
    windows: [18],
    chimney: 20,
  }),
];
const { houses, isBuilt } = backRow(
  [WIDTH, HEIGHT],
  [
    { edge: "y-min", at: 0, prop: BLUE_HOUSE },
    { edge: "y-min", at: 5, prop: RED_HOUSE },
    { edge: "y-min", at: 11, prop: GREEN_HOUSE },
    { edge: "y-min", at: 17, prop: BLUE_HOUSE },
  ],
);

/** The town behind the quay, the open sea everywhere else. */
function around(x: number, y: number, distance: number): Ground {
  if (y >= QUAY) {
    return { block: "deep-water", halves: 2 };
  }
  const isShed = y >= 0 && distance <= SHED_DEPTH;
  if (distance <= 3.3 || isShed || isBuilt(x, y)) {
    return { block: "paving", halves: 2 };
  }
  const tree = grain(x, y, 5) > 0.5 ? "palmier" : "arbre-rond";
  return {
    block: "grass",
    halves: 2,
    object: { prop: kit(y < QUAY - 1 && grain(x, y, 9) > 0.45 ? tree : "buisson") },
  };
}

const { walls, scenery } = streetSides(ID, [WIDTH, HEIGHT], {
  "y-min": [
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: OCHRE_TILES,
        plaster: SKY,
        door: 14,
        doorColor: "#d6504a",
        windows: [58],
        shutters: "#d6504a",
        dormer: 54,
      },
    },
    { kind: "shop", cells: 4, look: FISH_SHOP },
    { kind: "hedge", cells: 1 },
    { kind: "gate", cells: 3 },
    { kind: "hedge", cells: 1 },
    {
      kind: "inn",
      cells: 5,
      look: {
        roof: BLUE_TILES,
        plaster: PALE,
        storeys: 2,
        door: 50,
        doorColor: "#4f83bb",
        windows: [16, 90],
        shutters: "#4f83bb",
        isLit: true,
        chimney: 14,
      },
    },
    {
      kind: "cottage",
      cells: 4,
      look: {
        roof: RED_TILES,
        plaster: PALE,
        door: 56,
        doorColor: "#35588f",
        windows: [20],
        shutters: "#35588f",
        dormer: 22,
      },
    },
  ],
  "x-min": [
    { kind: "open", cells: HEIGHT - QUAY },
    { kind: "shed", cells: QUAY, paint: ["#8f3a34", "#b5524a", "#cc6a5c"] },
  ],
  "x-max": [
    { kind: "shed", cells: QUAY, paint: ["#3b6a86", "#5b91ad", "#7fb2c9"] },
    { kind: "open", cells: HEIGHT - QUAY },
  ],
});

export const sheet: MapSheet = {
  id: ID,
  isShipped: true,
  name: "Port de Poivressel",
  region: "Hoenn",
  place: "Poivressel, le grand port de Hoenn, un matin de marché.",
  intent:
    "Le marché d'un côté, le débarcadère de l'autre, trois jetées entre les deux. Celle du milieu est large et surveillée, les deux autres n'ont qu'une case : une poussée, et on finit à l'eau, où l'on avance moins vite.",
  cast: [
    ["pikachu", 9, 4, 0, "south"],
    ["blaziken", 11, 6, 0, "south"],
    ["machamp", 3, 7, 0, "south"],
    ["wingull", 8, 11, 1, "north"],
    ["sharpedo", 14, 9, 1, "west"],
    ["sableye", 18, 8, 1, "north"],
  ],
  draw: () =>
    layPiers(
      {
        margin: 9,
        around,
        // V: the edge of the quay. D: the wide jetty. B: old boards, one cell wide.
        grounds: [
          "vvvvvvvvvvvvvvvvvvvvvv",
          "vvvvvvvvvvvvvvvvvvvvvv",
          "vvvvvvvvvvvvvvvvvvvvvv",
          "vvvvvvvvvvvvvvvvvvvvvv",
          "VVVVVVVVVVVVVVVVVVVVVV",
          "wwwBwwwwwwDDwwwwwwBwww",
          "wwwBwwwwwwDDwwwwwwBwww",
          "wwwBwwwwwwDDwwwwwwBwww",
          "wwwBBBBwwwDDwwwBBBBwww",
          "wwwBwwwwwwDDwwwwwwBwww",
          "wwwBwwwwwwDDwwwwwwBwww",
          "wwwBwwDDDDDDDDDDwwBwww",
          "wwwBBBDDDDDDDDDDBBBwww",
          "wwwwwwDDDDDDDDDDwwwwww",
          "wwwwwwDDDDDDDDDDwwwwww",
          "wwwwwwwwwwwwwwwwwwwwww",
        ],
        heights: Array.from({ length: HEIGHT }, (_, y) =>
          y >= 11 && y <= 14 ? "2222223333333333222222" : "2".repeat(WIDTH),
        ),
        objects: [
          "f....................f",
          "..............c.......",
          "...e..............e...",
          "......f..l..l..c......",
          "..m.m....m..m....m.m..",
          "......................",
          "......................",
          ".....r.........r......",
          "......m........m......",
          "......................",
          "........o....o........",
          "......m........m......",
          ".......n.....n........",
          "......................",
          "......f........f......",
          "...o..............o...",
        ],
        legend: {
          c: { prop: kit("caisses") },
          e: { prop: kit("etal") },
          r: { prop: kit("barque") },
          n: { prop: own("filet", "Filet qui sèche", 1, dryingNet, [2, 1]) },
          f: { prop: own("peche", "Pêche du jour", 0.5, catchOfTheDay) },
          m: { prop: own("bitte", "Bitte d'amarrage", 0.5, bollard) },
          l: { prop: kit("lampadaire") },
          o: { prop: kit("bouee") },
        },
        scenery: [
          ...scenery,
          ...houses,
          { prop: RED_BOAT, x: -3, y: 9, turns: 1 },
          { prop: BLUE_BOAT, x: 12, y: 19, turns: 0 },
          { prop: GREEN_BOAT, x: 24.5, y: 8, turns: 3 },
          { prop: own("phare", "Phare", 6, () => addFoam(lighthouse())), x: 25.5, y: 14, turns: 1 },
        ],
        walls,
        spawns: { 2: [rectangle(8, 1, 6, 2), rectangle(8, 13, 6, 2)] },
      },
      { B: "clair", D: "sombre" },
    ),
};
