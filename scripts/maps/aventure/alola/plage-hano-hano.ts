import { type VoxelColor, VoxelModel } from "../../../voxel-model.js";
import { litGlass } from "../../../voxel-parts.js";
import { blob, grain, limb, type Prop, type Ramp, randomOf } from "../../../voxel-props/kit.js";
import { type Ground, isScattered, kit, type MapSheet, rectangle } from "../../map-kit.js";
import { layPiers } from "../../pier-kit.js";

const WALL: Ramp = ["#b48f6c", "#d6b58a", "#e6cd9f"];
const CORAL: Ramp = ["#a9523f", "#cf7152", "#e79a6f"];
const ROOF: Ramp = ["#1f6a70", "#2f8f8c", "#5bb8a6"];
const GLASS: Ramp = ["#2d4f6e", "#437a98", "#7fb6c4"];
const LAMP: VoxelColor = "#f4c766";
const [LIT_ROOM] = litGlass([LAMP]);
const THATCH: Ramp = ["#8a6236", "#b58a4c", "#d9b46c"];
const TRUNK: Ramp = ["#6f4c33", "#94683f", "#b88a55"];
const FROND: Ramp = ["#22704a", "#3a9a48", "#86c850"];
const HULL: Ramp = ["#5c3826", "#86512f", "#b27843"];

const WIDTH = 28;
const HEIGHT = 17;
const MIDDLE = (WIDTH - 1) / 2;

/** A floor of the hotel, as high as one of the houses in town (`street-kit`). */
const FLOOR = 36;
const WINDOW_STEP = 28;

/** One wing of the hotel: a hollow box, a band and a row of windows on its four sides at each floor. */
function wing(
  model: VoxelModel,
  [x0, y0]: readonly [number, number],
  [x1, y1]: readonly [number, number],
  floors: number,
): number {
  const top = floors * FLOOR;
  model.box([x0, y0, 0], [x1, y0 + 1, top], WALL[1]);
  model.box([x0, y1 - 1, 0], [x1, y1, top], WALL[1]);
  model.box([x0, y0, 0], [x0 + 1, y1, top], WALL[1]);
  model.box([x1 - 1, y0, 0], [x1, y1, top], WALL[1]);
  model.box([x0, y0, top], [x1, y1, top + 1], WALL[2]);
  const isLit = (a: number, b: number): boolean => grain(a, b, 17) < 0.28;
  for (let level = 0; level < floors; level++) {
    const z = level * FLOOR;
    model.box([x0 - 1, y0 - 1, z + FLOOR - 4], [x1 + 1, y1 + 1, z + FLOOR - 1], CORAL[1]);
    const window = (from: number, to: number, isAcross: boolean, at: number, out: number): void => {
      const count = Math.floor((to - from) / WINDOW_STEP);
      const start = Math.round((to - from - count * WINDOW_STEP) / 2) + from + 6;
      for (let index = 0; index < count; index++) {
        const a = start + index * WINDOW_STEP;
        const light = isLit(a, level * 7 + at);
        const pane = (from2: number, to2: number, low: number, high: number, tone: VoxelColor) =>
          isAcross
            ? model.box([from2, at, low], [to2, at, high], tone)
            : model.box([at, from2, low], [at, to2, high], tone);
        pane(a, a + 15, z + 2, z + 27, GLASS[0]);
        pane(a + 1, a + 7, z + 3, z + 26, light ? LIT_ROOM : GLASS[1]);
        pane(a + 9, a + 14, z + 3, z + 26, light ? LIT_ROOM : GLASS[2]);
        if (level === 0) {
          continue;
        }
        // A balcony, and what grows over it.
        const [low, high] = out < 0 ? [at - 7, at - 1] : [at + 1, at + 7];
        const slab = (up: number, to3: number, tone: VoxelColor, near: number, far: number) =>
          isAcross
            ? model.box([a - 2, near, up], [a + 17, far, to3], tone)
            : model.box([near, a - 2, up], [far, a + 17, to3], tone);
        slab(z, z + 1, WALL[2], low, high);
        const edge = out < 0 ? low : high;
        slab(z + 2, z + 9, index % 3 === 1 ? FROND[1] : WALL[0], edge, edge);
      }
    };
    window(x0, x1, true, y0, -1);
    window(x0, x1, true, y1, 1);
    window(y0, y1, false, x0, -1);
    window(y0, y1, false, x1, 1);
  }
  return top + 2;
}

/** A four-sided roof with wide eaves, in rows of tiles. */
function hip(
  model: VoxelModel,
  [x0, y0]: readonly [number, number],
  [x1, y1]: readonly [number, number],
  from: number,
): void {
  const depth = Math.floor((y1 - y0) / 2);
  for (let step = 0; step <= depth; step += 2) {
    const z = from + step;
    const tone = ROOF[step % 8 < 2 ? 0 : step % 8 < 6 ? 1 : 2];
    model.box([x0 + step, y0 + step, z], [x1 - step, y1 - step, z + 1], tone);
  }
}

/** The great hotel over the beach: two wings, a tower in the middle, arches and lanterns below. */
function hotel(): VoxelModel {
  const model = new VoxelModel();
  const side = wing(model, [-160, -34], [159, 62], 4);
  hip(model, [-168, -42], [167, 70], side);
  const tower = wing(model, [-60, -46], [59, 66], 6);
  hip(model, [-69, -55], [68, 75], tower);
  const top = tower + 64;
  model.box([-3, 7, top], [2, 12, top + 22], WALL[2]);
  model.box([3, 9, top + 9], [20, 10, top + 21], CORAL[1]);
  // The hall: a porch on columns, its doors open on the light.
  model.box([-20, -47, 0], [19, -47, 30], LIT_ROOM);
  model.box([-1, -48, 0], [0, -48, 30], CORAL[0]);
  model.box([-42, -71, 36], [41, -46, 40], CORAL[2]);
  model.box([-39, -68, 41], [38, -46, 43], ROOF[1]);
  for (const x of [-40, -17, 13, 36]) {
    model.box([x, -69, 0], [x + 4, -65, 35], WALL[2]);
    model.box([x - 1, -70, 0], [x + 5, -64, 4], CORAL[1]);
  }
  return model;
}

/** A tall palm of the shore, five cubes high, leaning towards the sea. */
function greatPalm(seed: number, height: number, lean: number): VoxelModel {
  const model = new VoxelModel();
  const random = randomOf(seed);
  const at = (along: number) => [lean * along ** 2, -6 * along, along * height] as const;
  const rings = Math.round(height / 5);
  for (let ring = 0; ring < rings; ring++) {
    const wide = (ring % 2 === 0 ? 5 : 4) - (ring / rings) * 1.6;
    limb(
      model,
      at(ring / rings),
      at((ring + 1) / rings),
      wide,
      wide,
      TRUNK[ring % 2 === 0 ? 2 : 1],
    );
  }
  blob(model, [0, 0, 1], [8, 8, 4], TRUNK[0]);
  const [tx, ty, tz] = at(1);
  for (let leaf = 0; leaf < 11; leaf++) {
    const angle = (leaf * 2 * Math.PI) / 11 + random() * 0.3;
    const reach = 32 + random() * 8;
    const rise = leaf % 2 === 0 ? 17 : 8;
    for (let step = 0; step <= 34; step++) {
      const along = step / 34;
      const z = tz + rise * Math.sin(along * 2.2) - 32 * along ** 2.5;
      const width = 6.5 * Math.sin(Math.PI * Math.min(1, along * 0.85 + 0.12));
      for (let across = -width; across <= width; across++) {
        const x = tx + Math.cos(angle) * along * reach - Math.sin(angle) * across;
        const y = ty + Math.sin(angle) * along * reach + Math.cos(angle) * across;
        const [u, v] = [Math.round(x / 2) * 2, Math.round(y / 2) * 2];
        const w = Math.round((z - Math.abs(across) * 0.7) / 2) * 2;
        const tone = Math.abs(across) < 1.2 ? 2 : (step >> 2) % 3 === 0 ? 0 : 1;
        model.box([u, v, w], [u + 1, v + 1, w + 1], FROND[tone]);
      }
    }
  }
  for (const [x, y] of [
    [5, 2],
    [-5, 3],
    [1, -6],
  ] as const) {
    blob(model, [tx + x, ty + y, tz - 5], [4, 4, 4], TRUNK[0]);
  }
  return model;
}

/** A parasol of palm leaves, and a deckchair in its shade. */
function parasol(): VoxelModel {
  const model = new VoxelModel();
  model.box([3, 3, 0], [4, 4, 30], TRUNK[1]);
  for (let step = 0; step < 14; step += 2) {
    const radius = 17 - step * 1.15;
    blob(model, [4, 4, 25 + step], [radius, radius, 1.4], THATCH[((step >> 1) % 3) as 0 | 1 | 2]);
  }
  for (let y = -10; y <= 8; y++) {
    const z = y < 0 ? 4 : 4 + y;
    model.box([-10, y, z], [-3, y, z + 1], (y + 10) % 6 < 3 ? CORAL[2] : "#e9dcb6");
  }
  model.box([-10, -10, 0], [-10, -9, 4], TRUNK[2]);
  model.box([-3, -10, 0], [-3, -9, 4], TRUNK[2]);
  model.box([-10, 6, 0], [-10, 7, 10], TRUNK[2]);
  model.box([-3, 6, 0], [-3, 7, 10], TRUNK[2]);
  return model;
}

/** Three boards stuck in the sand. */
function boards(): VoxelModel {
  const model = new VoxelModel();
  const colors = [
    [CORAL[1], "#f0d58c"],
    [ROOF[1], "#cfe3c0"],
    [LAMP, CORAL[0]],
  ] as const;
  for (const [index, [tone, band]] of colors.entries()) {
    const x = -8 + index * 8;
    const height = 32 - index * 3;
    for (let z = 0; z < height; z++) {
      const half = 3.6 * Math.sqrt(Math.max(0, 1 - (z / height) ** 4));
      const isBand = Math.abs(z - height * 0.6) < 3;
      const from = [Math.round(x - half), index * 2 - 1, z] as const;
      model.box(from, [Math.round(x + half), index * 2, z], isBand ? band : tone);
    }
  }
  return model;
}

/** An outrigger canoe drawn up on the sand, its float and its folded sail. */
function canoe(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -33; x <= 32; x++) {
    const along = (x + 0.5) / 33;
    const half = 8 * Math.sqrt(1 - along ** 2) + 1;
    const lift = Math.round(Math.abs(along) ** 3 * 9);
    for (let y = Math.floor(-half); y < half; y++) {
      const isSide = Math.abs(y + 0.5) > half - 2;
      model.box([x, y + 5, lift], [x, y + 5, lift + (isSide ? 11 : 3)], HULL[isSide ? 1 : 0]);
      if (isSide) {
        model.set(x, y + 5, lift + 11, CORAL[1]);
      }
    }
  }
  limb(model, [-24, -15, 3], [24, -15, 3], 2.6, 2.6, HULL[2]);
  for (const x of [-14, 13]) {
    limb(model, [x, 4, 11], [x, -15, 5], 1.4, 1.4, HULL[2]);
  }
  model.box([-4, 4, 3], [-3, 5, 46], TRUNK[2]);
  for (let z = 12; z < 44; z++) {
    const wide = Math.round((44 - z) * 0.55);
    model.box([-2, 4, z], [wide, 5, z], z % 12 < 4 ? CORAL[1] : "#e3cf9e");
  }
  return model;
}

const own = (
  id: string,
  name: string,
  footprint: Prop["footprint"],
  height: number,
  build: () => VoxelModel,
): Prop => ({
  id: `plage-hano-hano-${id}`,
  name,
  family: "Plage",
  note: "",
  footprint,
  height,
  build,
});
const HOTEL = { prop: own("hotel", "Grand hôtel", [14, 6], 8, hotel) };
const PALMS = [
  { prop: own("palmier-1", "Grand palmier", [1, 1], 5, () => greatPalm(3, 104, -14)) },
  { prop: own("palmier-2", "Grand palmier", [1, 1], 4, () => greatPalm(8, 82, 12)) },
] as const;
const PARASOL = { prop: own("parasol", "Parasol de paille", [1, 1], 1.5, parasol) };
const BOARDS = { prop: own("planches", "Planches de surf", [1, 1], 1, boards) };
const CANOE = { prop: own("pirogue", "Pirogue à voile", [3, 1], 1, canoe) };
const BUSH = { prop: kit("buisson") };
const BERRIES = { prop: kit("buisson-baies") };

/** The bay is an arc: this is how far a cell is from the middle of the water. */
const awayFromBay = (x: number, y: number): number => Math.hypot(x - MIDDLE, y - 19);
const isPier = (x: number, y: number): boolean =>
  (Math.abs(x - MIDDLE) < 1 && y >= 8 && y <= 15) ||
  (Math.abs(x - MIDDLE) < 2 && y >= 14 && y <= 15);

function groundAt(x: number, y: number): string {
  if (isPier(x, y)) {
    return "B";
  }
  const away = awayFromBay(x, y);
  const [tide, dune] = [Math.sin(x * 0.9) * 0.5, Math.sin(x * 0.7 + 1) * 0.7];
  if (away < 5.2 || away > 18.7) {
    return " ";
  }
  return away < 7.4
    ? "W"
    : away < 9.3 + tide
      ? "w"
      : away < 12.4 + tide
        ? "A"
        : away < 14.9 + dune
          ? "a"
          : "g";
}

function heightAt(x: number, y: number): number {
  if (isPier(x, y)) {
    return 3;
  }
  const away = awayFromBay(x, y) + Math.sin(x * 0.7 + 1) * 0.6;
  return away < 13.4 ? 2 : away < 15.6 ? 3 : 4;
}

/** By hand; the canoe starts from the left of its three cells. */
const CHOSEN = new Map([
  ["5,9", "p"],
  ["9,6", "p"],
  ["18,6", "p"],
  ["22,8", "p"],
  ["11,3", "K"],
  ["16,3", "K"],
  ["7,4", "K"],
  ["21,4", "K"],
  ["2,9", "K"],
  ["25,9", "K"],
  ["6,12", "s"],
  ["20,10", "C"],
  ["2,15", "o"],
  ["25,14", "o"],
  ["23,15", "o"],
  ["11,8", "o"],
  ["9,2", "h"],
  ["10,1", "h"],
  ["10,2", "h"],
  ["17,2", "h"],
  ["18,2", "h"],
  ["17,1", "h"],
  ["4,6", "h"],
  ["5,5", "h"],
  ["22,5", "h"],
  ["23,6", "h"],
  ["12,1", "b"],
  ["15,1", "b"],
]);

/** The open sea in front, the garden of the hotel behind. */
function coast(x: number, y: number, distance: number): Ground | null {
  const away = awayFromBay(x, y);
  const isTerrace = y < 0 && y > -8 && Math.abs(x - MIDDLE) < 8.6;
  if (!isTerrace && distance > 8 + grain(x >> 1, y >> 1, 3)) {
    return null;
  }
  const beachEnd = 9.3 + Math.max(0, y - 16) * 1.1;
  if (away < beachEnd || y > 20) {
    return { block: away < 7.4 || y > 18 ? "deep-water" : "water", halves: 2 };
  }
  if (isTerrace) {
    return { block: Math.abs(x - MIDDLE) < 2.1 || y < -1 ? "paving" : "grass", halves: 4 };
  }
  if (y > 13) {
    return {
      block: away < beachEnd + 2 ? "wet-sand" : "sand",
      halves: y > 17 || distance > 4 ? 2 : 3,
    };
  }
  const ground = { block: distance < 1.5 ? "sand" : "grass", halves: 4 };
  if (distance > 1.4 && isScattered(x, y, 2, 21)) {
    return { ...ground, object: PALMS[(x + y) & 1] ?? PALMS[0] };
  }
  return isScattered(x, y, 1, 6)
    ? { ...ground, object: grain(x, y, 2) < 0.3 ? BERRIES : BUSH }
    : ground;
}

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );

export const sheet: MapSheet = {
  id: "plage-hano-hano",
  isShipped: true,
  name: "Plage Hano-Hano",
  region: "Alola",
  place: "La plage du grand hôtel, au sud d'Akala.",
  intent:
    "Une baie en croissant sous les fenêtres du grand hôtel. La dune à palmiers fait le tour par le haut, le sable mouillé coupe au plus court, et le ponton au milieu donne une belle vue, avec l'eau profonde des deux côtés.",
  cast: [
    ["sandygast", 7, 8, 0, "east"],
    ["pikachu", 5, 11, 0, "east"],
    ["exeggutor-alola", 14, 4, 1, "south"],
    ["crabrawler", 19, 8, 1, "west"],
    ["wingull", 13, 13, 1, "west"],
    ["vaporeon", 8, 11, 0, "east"],
  ],
  draw: () =>
    layPiers(
      {
        margin: 10,
        around: coast,
        scenery: [{ ...HOTEL, x: 7, y: -2 }],
        heights: drawn((x, y) => String(heightAt(x, y))),
        grounds: drawn(groundAt),
        objects: drawn((x, y) => CHOSEN.get(`${x},${y}`) ?? "."),
        legend: {
          p: PARASOL,
          s: BOARDS,
          C: CANOE,
          K: { prop: kit("palmier") },
          o: { prop: kit("rochers-tas") },
          h: { prop: kit("herbes"), isTallGrass: true },
          b: BERRIES,
        },
        spawns: { 2: [rectangle(3, 10, 2, 3), rectangle(23, 10, 2, 3)] },
      },
      { B: "clair" },
    ),
};
