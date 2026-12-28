/**
 * Pontoons, taken to pieces so that a deck of any shape can be put together: the boards one walks on,
 * and the piles that carry them, which stand in the water next to the deck. `maps/pier-kit.ts` lays
 * them. They keep the look of the "ponton" of `places.ts`: wide boards, a rope around each pile.
 */
import { type VoxelColor, VoxelModel } from "../voxel-model.js";
import { addFoam } from "../voxel-parts.js";
import { blob, grain, limb, type Prop } from "./kit.js";
import { GREYED_WOOD, IRON, WOOD } from "./places.js";

type Tones = readonly [VoxelColor, VoxelColor, VoxelColor, VoxelColor];

export const PIER_WOODS = {
  clair: WOOD,
  gris: GREYED_WOOD,
  sombre: ["#3b2a2c", "#5f4238", "#7f5a45", "#a57d59"],
} as const satisfies Readonly<Record<string, Tones>>;
export type PierWood = keyof typeof PIER_WOODS;

const ROPE: Tones = ["#a8895a", "#d8c088", "#f0dcae", "#fff4d2"];
const SHADOW: VoxelColor = "#241f30";
/** Voxels in half a block, as the game stacks them (24 a cell, blocks slightly squashed). */
const HALF_BLOCK = 24 * 0.866 * 0.5;
const VARIANTS = 3;
export const pierRise = (halves: number): number => Math.round(halves * HALF_BLOCK);

/** Four boards across the walk, one voxel thick: a Pokemon stands on them, not in them. */
export function layDeck(model: VoxelModel, wood: PierWood, seed: number): void {
  const [dark, brown, honey, pale] = PIER_WOODS[wood];
  for (let board = 0; board < 4; board++) {
    const from = -12 + board * 6;
    const tone = grain(board, seed, 3);
    const face = tone < 0.28 ? brown : honey;
    model.box([from, -12, 0], [from + 4, 11, 0], face);
    model.box([from + 5, -12, 0], [from + 5, 11, 0], dark);
    // A lit edge, a vein or two, and the nails.
    model.box([from, -12, 0], [from, 11, 0], face === honey ? pale : honey);
    const vein = -9 + Math.floor(grain(board, seed, 7) * 12);
    model.box([from + 2, vein, 0], [from + 2, vein + 5, 0], face === honey ? brown : dark);
    for (const y of [-10, 9]) {
      model.set(from + 3, y, 0, IRON[0]);
    }
  }
}

/** A pile; one that stands above the deck has a pale top and a rope around its head. */
function pile(
  model: VoxelModel,
  [x, y]: readonly [number, number],
  top: number,
  isMooring: boolean,
  wood: PierWood,
): void {
  const [dark, brown, honey, pale] = PIER_WOODS[wood];
  limb(model, [x, y, 0], [x, y, top], 2.6, 2.6, brown);
  model.paint((u, v, z) => {
    if (Math.hypot(u + 0.5 - x, v + 0.5 - y) > 3.4 || model.colorAt(u, v, z) !== brown) {
      return null;
    }
    return z < 3 ? dark : u + v > x + y + 1 ? dark : u + v < x + y - 2 ? honey : null;
  });
  if (!isMooring) {
    return;
  }
  blob(model, [x, y, top + 1], [3, 3, 1.2], pale);
  for (const [z, tone] of [
    [top - 5, ROPE[1]],
    [top - 3.4, ROPE[2]],
  ] as const) {
    blob(model, [x, y, z], [3.7, 3.7, 1], tone, 3);
  }
}

/**
 * What a deck shows to the water, drawn on the cell of water: the ends of its boards, the beam under
 * them, the dark below and a pile in the middle. `sides`: where the deck is, among the top (1), the
 * right (2), the bottom (4) and the left (8) of the cell.
 */
function piles(sides: number, halves: number, isTall: boolean, wood: PierWood): VoxelModel {
  const model = new VoxelModel();
  const [dark, brown, honey, pale] = PIER_WOODS[wood];
  const rise = pierRise(halves);
  const heads: [number, number][] = [];
  for (let side = 0; side < 4; side++) {
    if (((sides >> side) & 1) === 0) {
      continue;
    }
    // `along` runs with the edge, `out` leaves it towards the water.
    const put = (along: number, out: number, z: number, color: VoxelColor): void => {
      const [x, y] = [
        [along, 11 - out],
        [11 - out, along],
        [along, -12 + out],
        [-12 + out, along],
      ][side] as [number, number];
      if (z >= 0) {
        model.set(x, y, z, color);
      }
    };
    for (let along = -12; along < 12; along++) {
      for (let z = 0; z < rise - 5; z++) {
        put(along, 0, z, SHADOW);
      }
      for (let z = rise - 5; z < rise - 2; z++) {
        put(along, 0, z, dark);
        put(along, 1, z, z === rise - 3 ? brown : dark);
      }
      const board = Math.floor((along + 12) / 6);
      const reach = 2 + Math.floor(grain(board, sides + side, halves) * 2);
      for (let out = 0; out < reach && (along + 12) % 6 !== 5; out++) {
        put(along, out, Math.max(0, rise - 2), brown);
        put(along, out, Math.max(0, rise - 1), out === reach - 1 ? pale : honey);
      }
    }
    heads.push(
      [[0, 8.5] as const, [8.5, 0] as const, [0, -8.5] as const, [-8.5, 0] as const][side] as [
        number,
        number,
      ],
    );
  }
  for (const [index, at] of heads.entries()) {
    const isMooring = isTall && index === 0;
    if (isMooring || rise > 0) {
      pile(model, at, isMooring ? rise + 9 : rise - 3, isMooring, wood);
    }
  }
  // A grey pontoon stands in a bog, where nothing foams.
  return rise > 0 && wood !== "gris" ? addFoam(model) : model;
}

/** One turn less of each set of sides: the others are the same, turned. */
const SIDE_SETS = [1, 3, 5, 7, 15] as const;

/** The set to draw and how to turn it, the map counting its quarter turns from bottom to right. */
export function turnedSides(sides: number): { readonly set: number; readonly turns: number } {
  for (const set of SIDE_SETS) {
    let turned: number = set;
    for (let turns = 0; turns < 4; turns++) {
      if (turned === sides) {
        return { set, turns };
      }
      // Bottom to right, right to top, top to left, left to bottom.
      turned =
        (turned & 4 ? 2 : 0) | (turned & 2 ? 1 : 0) | (turned & 1 ? 8 : 0) | (turned & 8 ? 4 : 0);
    }
  }
  throw new Error(`Côtés de ponton inconnus : ${sides}`);
}

const prop = (id: string, name: string, build: () => VoxelModel): Prop => ({
  id,
  name,
  family: "Pontons",
  note: "",
  footprint: [1, 1],
  height: 0,
  stand: "on",
  build,
});

const WOODS = Object.keys(PIER_WOODS) as PierWood[];
export const deckId = (wood: PierWood, seed: number): string =>
  `ponton-planches-${wood}-${(seed % VARIANTS) + 1}`;
export const pilesId = (wood: PierWood, set: number, halves: number, isTall: boolean): string =>
  `ponton-pieux-${wood}-${set}-${halves}${isTall ? "-haut" : ""}`;

/** Not shown one by one in the workshop: pieces, of which a map only takes the ones it needs. */
export const PIERS: readonly Prop[] = WOODS.flatMap((wood) => [
  ...Array.from({ length: VARIANTS }, (_, seed) =>
    prop(deckId(wood, seed), "Planches de ponton", () => {
      const model = new VoxelModel();
      layDeck(model, wood, seed);
      return model;
    }),
  ),
  ...SIDE_SETS.flatMap((set) =>
    [0, 1, 2, 3, 4].flatMap((halves) =>
      [false, true].map((isTall) =>
        prop(pilesId(wood, set, halves, isTall), "Pieux de ponton", () =>
          piles(set, halves, isTall, wood),
        ),
      ),
    ),
  ),
]);

/** A cast-iron bollard: a wide head on a stout neck, and a thick pale rope that runs to the water. */
export function bollard(): VoxelModel {
  const model = new VoxelModel();
  const [dark, tone, light] = ["#232a3b", "#3d4963", "#8b9cb8"] as const;
  model.box([-8, -8, 0], [7, 7, 1], dark);
  limb(model, [0, 0, 2], [0, 0, 15], 4.6, 4, tone);
  for (const [z, radius] of [
    [3.4, 6.8],
    [6, 6.2],
  ] as const) {
    blob(model, [0, 0, z], [radius, radius, 1.5], ROPE[2]);
    blob(model, [0, 0, z - 1.2], [radius - 0.6, radius - 0.6, 0.7], ROPE[0]);
  }
  blob(model, [0, 0, 16.5], [7.6, 7.6, 2.6], tone, 3);
  blob(model, [-1, 1, 18.6], [5, 5, 1.2], light);
  for (let step = 0; step <= 30; step++) {
    // The slack lies on the ground in a wave.
    const [x, y] = [5 + step * 0.22, -2 - step * 0.32 + Math.sin(step * 0.35) * 1.8];
    blob(model, [x, y, 1.6], [1.5, 1.5, 1.5], step % 6 < 2 ? ROPE[0] : ROPE[2]);
  }
  return model;
}
