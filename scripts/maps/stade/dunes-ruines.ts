import { type VoxelColor, VoxelModel } from "../../voxel-model.js";
import { blob, boulder, grain, limb, type Prop, type Ramp } from "../../voxel-props/kit.js";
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

const STONE: Ramp = ["#8f6a4a", "#b98f62", "#d9b683"];
const WORN: Ramp = ["#7a5a48", "#a37a58", "#c79d70"];
const SAND: Ramp = ["#c8963f", "#dcb35c", "#e8c878"];
const TEAL: Ramp = ["#2d6a70", "#3f9490", "#79c0a8"];
const GOLD: Ramp = ["#a86f2a", "#e0a63c", "#ffd97a"];
const BONE: Ramp = ["#a8977c", "#cdbd9c", "#e4d8bb"];
const NIGHT: VoxelColor = "#33262e";

/** Blocks laid in courses: a dark joint under each, a worn corner here and there. */
function masonry(
  model: VoxelModel,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  seed: number,
  tones: Ramp = STONE,
): void {
  for (let x = from[0]; x <= to[0]; x++) {
    for (let y = from[1]; y <= to[1]; y++) {
      for (let z = from[2]; z <= to[2]; z++) {
        const course = Math.floor(z / 10);
        const along = Math.floor((x + y + 400 + (course % 2) * 9) / 18);
        const isJoint = z % 10 === 0 || (x + y + 400 + (course % 2) * 9) % 18 === 0;
        const tone = grain(along, course, seed);
        model.set(x, y, z, isJoint ? tones[0] : tone > 0.7 ? tones[2] : tones[1]);
      }
    }
  }
}

/** Sand blown against the foot of something. */
function drift(model: VoxelModel, x: number, y: number, half: number, height: number): void {
  for (let u = -half; u <= half; u++) {
    for (let v = -half; v <= half; v++) {
      const top = height * (1 - Math.hypot(u, v) / half);
      for (let z = 0; z < top; z++) {
        model.set(x + u, y + v, z, z > top - 2 && u + v < 0 ? SAND[2] : SAND[1]);
      }
    }
  }
}

/** A fluted column, whole or broken, on a square foot. */
function column(height: number, isWhole: boolean): VoxelModel {
  const model = new VoxelModel();
  model.box([-10, -10, 0], [9, 9, 3], STONE[0]);
  model.box([-9, -9, 4], [8, 8, 6], STONE[2]);
  for (let z = 7; z < height; z++) {
    for (let x = -7; x < 7; x++) {
      for (let y = -7; y < 7; y++) {
        const far = Math.hypot(x + 0.5, y + 0.5);
        const angle = Math.atan2(y + 0.5, x + 0.5);
        const isGroove = Math.floor(((angle + Math.PI) * 6) / Math.PI) % 2 === 0;
        const isDrum = z % 15 === 0;
        const isGone = !isWhole && z > height - 9 && x * 0.8 + y * 0.5 > (height - z) * 1.6 - 8;
        if (far < (isGroove ? 5.6 : 6.6) && !isGone) {
          model.set(x, y, z, isDrum || isGroove ? STONE[0] : STONE[1]);
        }
      }
    }
  }
  if (isWhole) {
    model.box([-8, -8, height], [7, 7, height + 2], TEAL[1]);
    model.box([-9, -9, height + 3], [8, 8, height + 6], STONE[1]);
    model.box([-10, -10, height + 7], [9, 9, height + 8], STONE[2]);
  }
  drift(model, -7, -7, 6, 4);
  return model;
}

/** A piece of column lying in the sand, two cells long. */
function fallenColumn(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -21; x < 21; x++) {
    for (let y = -7; y < 7; y++) {
      for (let z = 0; z < 13; z++) {
        const far = Math.hypot(y + 0.5, z - 5.5);
        const angle = Math.atan2(z - 5.5, y + 0.5);
        const isGroove = Math.floor(((angle + Math.PI) * 6) / Math.PI) % 2 === 0;
        const isGap = x === 3 || x === 4;
        if (far < (isGroove ? 5.8 : 6.8) && !isGap) {
          const isEnd = x === -21 || x === 20;
          model.set(x, y, z, isEnd ? STONE[2] : isGroove ? STONE[0] : z > 8 ? STONE[2] : STONE[1]);
        }
      }
    }
  }
  drift(model, -12, 7, 6, 5);
  drift(model, 12, -7, 6, 5);
  return model;
}

/** An offering table, low, a turquoise sun set in its top. */
/** The top of an altar, laid on a cell half a block up: one steps onto it. */
function altarTop(): VoxelModel {
  const model = new VoxelModel();
  model.box([-12, -12, 0], [11, 11, 0], STONE[2]);
  for (let x = -12; x < 12; x++) {
    for (let y = -12; y < 12; y++) {
      const far = Math.hypot(x + 0.5, y + 0.5);
      const angle = Math.atan2(y + 0.5, x + 0.5);
      const isRay = Math.floor(((angle + Math.PI) * 6) / Math.PI) % 2 === 0;
      const isRim = Math.max(Math.abs(x + 0.5), Math.abs(y + 0.5)) > 11;
      if (isRim) {
        model.set(x, y, 0, STONE[1]);
      } else if (far < 4) {
        model.set(x, y, 0, GOLD[1]);
      } else if (far < 9 && far > 5) {
        model.set(x, y, 0, isRay ? TEAL[1] : TEAL[0]);
      }
    }
  }
  return model;
}

/** The front of the temple, half swallowed by the dune behind it: steps, six columns, a carved sun. */
function temple(): VoxelModel {
  const model = new VoxelModel();
  for (let step = 0; step < 4; step++) {
    model.box(
      [-66 + step, -42 + step * 6, 0],
      [65 - step, 40, step * 5 + 4],
      STONE[step % 2 === 0 ? 1 : 0],
    );
    model.box([-66 + step, -42 + step * 6, step * 5 + 4], [65 - step, 40, step * 5 + 4], STONE[2]);
  }
  masonry(model, [-58, 4, 20], [57, 40, 84], 3);
  // The door goes down into the dark, a lintel of gold and turquoise over it.
  model.box([-15, 3, 20], [14, 4, 62], TEAL[0]);
  for (let x = -11; x <= 10; x++) {
    for (let z = 20; z <= 57; z++) {
      for (let y = 3; y < 16; y++) {
        model.remove(x, y, z);
      }
      model.set(x, 16, z, NIGHT);
    }
  }
  model.box([-18, 1, 60], [17, 4, 66], GOLD[1]);
  for (const x of [-50, -34, -22, 21, 33, 49]) {
    for (let z = 20; z <= 82; z++) {
      const isRing = z < 24 || z > 78;
      blob(
        model,
        [x, -12, z + 0.5],
        isRing ? [6.4, 6.4, 0.6] : [4.8, 4.8, 0.6],
        isRing ? STONE[2] : z % 16 === 0 ? STONE[0] : STONE[1],
      );
    }
  }
  masonry(model, [-62, -20, 83], [61, 40, 94], 8);
  model.box([-64, -22, 95], [63, 40, 98], STONE[2]);
  model.box([-60, -21, 86], [59, -21, 91], TEAL[1]);
  for (let x = -58; x < 58; x += 8) {
    model.box([x, -22, 87], [x + 3, -22, 90], GOLD[1]);
  }
  // A stepped crown, one corner of it gone, and the sun in the middle.
  for (let tier = 0; tier < 4; tier++) {
    const wide = 48 - tier * 12;
    const broken = tier > 1 ? 10 : 0;
    masonry(
      model,
      [-wide, -14 + tier * 3, 99 + tier * 8],
      [wide - 1 - broken, 38, 106 + tier * 8],
      tier + 11,
    );
  }
  for (let x = -15; x < 15; x++) {
    for (let z = -15; z < 15; z++) {
      const far = Math.hypot(x + 0.5, z + 0.5);
      const angle = Math.atan2(z + 0.5, x + 0.5);
      const isRay = Math.floor(((angle + Math.PI) * 8) / Math.PI) % 2 === 0;
      if (far < 15 && (far < 10 || isRay)) {
        model.box(
          [x, -17, 112 + z],
          [x, -15, 112 + z],
          far < 6 ? GOLD[2] : far < 9 ? TEAL[1] : GOLD[1],
        );
      }
    }
  }
  // The dune that takes it back, one side more than the other.
  for (let x = -70; x < 70; x++) {
    for (let y = -40; y < 44; y++) {
      const side = Math.max(0, (x - 18) / 50);
      const top = side ** 1.5 * (46 + y * 0.75) + Math.sin(y / 9 + x / 14) * 2;
      for (let z = 0; z < top; z++) {
        model.set(x, y, z, z > top - 1.5 ? SAND[2] : SAND[1]);
      }
    }
  }
  return model;
}

/** A needle of stone covered in signs, its gilded tip still on. */
function obelisk(): VoxelModel {
  const model = new VoxelModel();
  masonry(model, [-14, -14, 0], [13, 13, 9], 2, WORN);
  for (let z = 10; z < 96; z++) {
    const half = Math.round(9 - (z - 10) * 0.035);
    const isTip = z > 84;
    const tip = isTip ? Math.max(0, half - Math.round((z - 84) * 0.62)) : half;
    if (tip === 0) {
      continue;
    }
    for (let x = -tip; x < tip; x++) {
      for (let y = -tip; y < tip; y++) {
        const isEdge = x === -tip || y === -tip || x === tip - 1 || y === tip - 1;
        if (!isEdge) {
          continue;
        }
        const across = Math.abs(x) === tip || x === tip - 1 ? y : x;
        const isSign =
          !isTip && z % 9 > 2 && across > -5 && across < 4 && grain(across >> 1, z >> 1, 7) > 0.55;
        model.set(
          x,
          y,
          z,
          isTip
            ? x < 0
              ? GOLD[1]
              : GOLD[2]
            : isSign
              ? TEAL[0]
              : z % 21 === 0
                ? STONE[0]
                : STONE[1],
        );
      }
    }
  }
  drift(model, 8, 8, 12, 12);
  return model;
}

/** A head as tall as a house, sunk to the lips, looking at whoever fights here. */
function colossus(): VoxelModel {
  const model = new VoxelModel();
  blob(model, [0, 2, 30], [27, 24, 46], STONE[1], 3);
  // The headcloth: wide, striped, squared at the brow.
  for (let z = 0; z < 84; z++) {
    const half = z > 60 ? 34 - ((z - 60) / 24) ** 2 * 20 : 34 + (60 - z) * 0.12;
    for (let x = Math.round(-half); x < Math.round(half); x++) {
      for (let y = -12; y < 26; y++) {
        const isFace = Math.abs(x + 0.5) < 22 && y < 0 && z < 60;
        const depth = z > 66 ? (z - 66) * 0.9 : 0;
        if (!isFace && y > -13 + depth && y < 26 - depth) {
          const isBand = Math.floor(z / 6) % 2 === 0;
          model.set(x, y, z, isBand ? TEAL[1] : GOLD[1]);
        }
      }
    }
  }
  model.box([-26, -16, 58], [25, -10, 64], GOLD[2]);
  blob(model, [0, -17, 64], [5, 3, 6], TEAL[2]);
  // Brow, nose, eyes, mouth: a few planes, no more.
  for (const side of [-1, 1]) {
    model.box([side < 0 ? -17 : 4, -24, 47], [side < 0 ? -5 : 16, -18, 50], STONE[2]);
    model.box([side < 0 ? -16 : 5, -22, 39], [side < 0 ? -6 : 15, -18, 46], STONE[0]);
    model.box([side < 0 ? -14 : 7, -23, 40], [side < 0 ? -8 : 13, -22, 44], NIGHT);
    model.box([side < 0 ? -12 : 9, -24, 41], [side < 0 ? -10 : 11, -23, 43], TEAL[2]);
  }
  for (let z = 24; z < 48; z++) {
    const out = Math.round((48 - z) * 0.28);
    // The tip of the nose fell off long ago.
    model.box([-3, -23 - (z < 30 ? 2 : out), z], [2, -20, z], z < 30 ? STONE[0] : STONE[2]);
  }
  model.box([-10, -23, 14], [9, -20, 16], STONE[0]);
  model.box([-9, -24, 17], [8, -20, 19], STONE[2]);
  model.box([-8, -24, 11], [7, -20, 13], STONE[2]);
  for (const [x, y, half, height] of [
    [-30, -14, 22, 24],
    [32, -8, 24, 32],
    [6, -24, 16, 11],
    [0, 26, 30, 30],
  ] as const) {
    drift(model, x, y, half, height);
  }
  return model;
}

/** What is left of something very big: five pairs of ribs out of the sand. */
function ribs(): VoxelModel {
  const model = new VoxelModel();
  for (let pair = 0; pair < 5; pair++) {
    const x = -56 + pair * 27;
    const size = [0.72, 0.95, 1, 0.86, 0.62][pair] ?? 1;
    for (const side of [-1, 1]) {
      const isBroken = pair === 3 && side === 1;
      let from: readonly [number, number, number] = [x, side * 27 * size, 0];
      for (let step = 1; step <= (isBroken ? 4 : 9); step++) {
        const angle = (step / 9) * 1.35;
        const to = [
          x + step * 1.2,
          side * (27 * size + Math.sin(angle * 1.9) * 12 - angle * 21 * size),
          Math.sin(angle) * 66 * size,
        ] as const;
        const thick = 4.6 - step * 0.33;
        limb(
          model,
          from,
          to,
          thick,
          thick - 0.3,
          step > 6 ? BONE[2] : step > 2 ? BONE[1] : BONE[0],
        );
        from = to;
      }
      drift(model, x, Math.round(side * 27 * size), 9, 7);
    }
  }
  return model;
}

/** A clay jar and its smaller neighbour, painted, one of them cracked. */
function jars(): VoxelModel {
  const model = new VoxelModel();
  for (const [x, y, size] of [
    [-4, 2, 1],
    [6, -5, 0.68],
  ] as const) {
    for (let z = 0; z < 22 * size; z++) {
      const along = z / (22 * size);
      const radius =
        (along < 0.75 ? 3.4 + Math.sin(along * 3.6) * 4.2 : along < 0.9 ? 3 : 4.2) * size;
      const isBand = along > 0.45 && along < 0.6;
      blob(
        model,
        [x, y, z + 0.5],
        [radius, radius, 0.6],
        isBand ? TEAL[1] : along > 0.9 ? "#8a4632" : "#b8653f",
      );
    }
  }
  drift(model, 2, 5, 6, 4);
  return model;
}

const own = (
  id: string,
  name: string,
  height: number,
  build: () => VoxelModel,
  more: Partial<Prop> = {},
): Prop => ({
  id: `dunes-ruines-${id}`,
  name,
  family: "Ruines",
  note: "",
  footprint: [1, 1],
  height,
  build,
  ...more,
});

const cliff = (seed: number): Prop =>
  own(`falaise-${seed}`, "Piton rocheux", 3, () => {
    const model = new VoxelModel();
    boulder(model, [0, 2], [34, 30, 62], ["#a0623f", "#c98452", "#e4ab70"], {
      seed,
      sides: 7,
      slope: 0.25,
      top: 0.5,
    });
    boulder(model, [-20, -16], [18, 16, 30], ["#a0623f", "#c98452", "#e4ab70"], {
      seed: seed + 3,
      sides: 6,
      slope: 0.3,
    });
    model.paint((x, y, z) =>
      Math.floor(z + grain(x >> 3, y >> 3, seed) * 3) % 14 < 3 &&
      model.colorAt(x, y, z) !== "#e4ab70"
        ? "#8a5038"
        : null,
    );
    return model;
  });

const COLUMN = own("colonne", "Colonne", 3, () => column(58, true));
const STUMP = own("colonne-brisee", "Colonne brisée", 1, () => column(26, false));
const FALLEN = own("colonne-tombee", "Colonne couchée", 0.5, fallenColumn, { footprint: [2, 1] });
const ALTAR = own("autel", "Autel", 0, altarTop, { stand: "on" });
const JARS = own("jarres", "Jarres", 1, jars);
const TEMPLE = own("temple", "Temple", 5, temple);
const OBELISK = own("obelisque", "Obélisque", 4, obelisk);
const COLOSSUS = own("colosse", "Tête de colosse", 3.5, colossus);
const RIBS = own("cotes", "Ossements", 3, ribs);
const CLIFFS = [cliff(3), cliff(8)] as const;
const CACTUS = { prop: kit("cactus") };
const DRY = { prop: kit("herbes-seches") };

const SIDE = 20;
const facing = (cells: Cells): Cells[] => [cells, across(cells, SIDE, SIDE)];

/** The pool of the oasis, at the left corner of the first view. */
const POOL = { x: -3.5, y: SIDE + 0.5 };

const PIECES = [
  { prop: TEMPLE, x: 9.5, y: -4, turns: 0 },
  { prop: COLOSSUS, x: SIDE + 3, y: 9, turns: 3 },
  { prop: RIBS, x: 11, y: SIDE + 3, turns: 0 },
  { prop: OBELISK, x: 5, y: -2 },
  { prop: OBELISK, x: 14, y: -2 },
  { prop: OBELISK, x: -3, y: 8 },
  { prop: OBELISK, x: -3, y: 12 },
  ...[
    [-1.4, SIDE + 0.6],
    [-3, SIDE - 1.7],
    [-5.3, SIDE - 1.2],
    [-5.6, SIDE + 1.6],
    [-3.4, SIDE + 2.9],
  ].map(([x = 0, y = 0]) => ({ prop: kit("palmier"), x, y })),
  { prop: CLIFFS[0], x: -4, y: -4 },
  { prop: CLIFFS[1], x: -5, y: 1 },
  { prop: CLIFFS[1], x: SIDE + 3, y: -4 },
  { prop: CLIFFS[0], x: SIDE + 4, y: 1 },
  { prop: CLIFFS[0], x: SIDE + 3, y: SIDE + 3, turns: 2 },
  { prop: CLIFFS[1], x: SIDE + 4, y: SIDE - 3, turns: 1 },
];

function around(x: number, y: number, distance: number): Ground {
  const toPool = Math.hypot(x - POOL.x, (y - POOL.y) * 1.2);
  if (toPool < 1.9) {
    return toPool < 1.2
      ? { block: "water", halves: 2, object: { prop: kit("nenuphars") } }
      : { block: "water", halves: 2 };
  }
  if (toPool < 4.2) {
    const isGrass = toPool < 3.2;
    const ground = { block: isGrass ? "grass" : "sand", halves: 2 };
    return isGrass && grain(x, y, 6) > 0.7
      ? { ...ground, object: { prop: kit("fleurs") } }
      : ground;
  }
  const swell = Math.sin(x * 0.55 + y * 0.3) + Math.sin(y * 0.5 - x * 0.2 + 2);
  const ground = {
    block: "sand",
    halves: 2 + Math.max(0, Math.round(swell * Math.min(1, distance / 3) * 1.4)),
  };
  if (
    PIECES.some(
      (piece) =>
        Math.hypot(piece.x - x, piece.y - y) <
        (piece.prop === TEMPLE || piece.prop === RIBS ? 4 : 2.2),
    )
  ) {
    return { ...ground, halves: 2 };
  }
  if (isScattered(x, y, 2, 3)) {
    return { ...ground, object: grain(x, y, 2) > 0.45 ? CACTUS : DRY };
  }
  return ground;
}

/** Two big dunes across from each other, two lower ones, and flat sand up to the ruin. */
function heightAt(x: number, y: number): number {
  const dune = (cx: number, cy: number, high: number, wide: number): number =>
    high * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * wide * wide));
  const last = SIDE - 1;
  const rise =
    dune(3, 4, 4.4, 2.5) +
    dune(last - 3, last - 4, 4.4, 2.5) +
    dune(last - 3, 3, 2.6, 2.3) +
    dune(3, last - 3, 2.6, 2.3);
  return 2 + Math.round(rise);
}

const isRuin = (x: number, y: number): boolean => x >= 6 && x <= 13 && y >= 6 && y <= 13;
const isTerrace = (x: number, y: number): boolean => x >= 7 && x <= 12 && y >= 7 && y <= 12;
/** Half a block above the terrace, in the middle of it. */
const isAltar = (x: number, y: number): boolean => (x === 9 && y === 9) || (x === 10 && y === 10);

export const sheet: MapSheet = {
  id: "dunes-ruines",
  isShipped: true,
  name: "Dunes et Ruines",
  place: "Stade de Combat",
  intent:
    "Une terrasse de temple au milieu du sable, ses colonnes coupent la vue de tous les côtés, deux autels où monter au centre. Prendre les ruines met à l'abri des tirs ; tenir une des deux grandes dunes donne la hauteur, mais à découvert.",
  replaces: "desert",
  cast: [
    ["sandslash", 3, 4, 1, "east"],
    ["pikachu", 9, 16, 0, "north"],
    ["charizard", 12, 15, 0, "north"],
    ["onix", 10, 3, 1, "south"],
    ["eevee", 10, 11, 0, "west"],
    ["cubone", 9, 8, 1, "south"],
  ],
  draw: () => {
    const cells = Array.from({ length: SIDE }, (_, y) =>
      Array.from({ length: SIDE }, (_unused, x) => ({ x, y })),
    );
    return {
      margin: 6,
      around,
      heights: cells.map((line) =>
        line
          .map(({ x, y }) =>
            isAltar(x, y) ? 5 : isTerrace(x, y) ? 4 : isRuin(x, y) ? 3 : heightAt(x, y),
          )
          .join(""),
      ),
      grounds: halfTurn([
        "    aaaaavvaaaaa    ",
        "  aaaaaaavvaaaaaaa  ",
        " aaaaaaaapvaaaaaaaa ",
        " aaaaaaaavpaaaaaaaa ",
        "aaaaaaaaavvaaaaaaaaa",
        "aaaaaaaappppaaaaaaaa",
        "aaaaaakkkkkkkkaaaaaa",
        "aaaaaakvvvvvvkaaaaaa",
        "aaaaaakvvvvvvkaaaaaa",
        "aaaaaakvvvvvvkaaaaaa",
      ]),
      // Written whole: the fallen columns, two cells long, start from their left cell.
      objects: [
        "    ............    ",
        "  ................  ",
        " .............c.... ",
        " .......j.......... ",
        ".......s..........c.",
        "...............F....",
        "......I..s...I......",
        ".........j..........",
        "...j................",
        "......s..A...s......",
        "......s...A..s......",
        "................j...",
        "..........j.........",
        "......I...s..I......",
        "...F................",
        ".c..........s.......",
        " ..........j....... ",
        " ....c............. ",
        "  ................  ",
        "    ............    ",
      ],
      legend: {
        I: { prop: COLUMN },
        s: { prop: STUMP },
        F: { prop: FALLEN },
        A: { prop: ALTAR },
        j: { prop: JARS },
        c: { prop: CACTUS.prop },
      },
      scenery: PIECES,
      spawns: {
        2: facing(rectangle(6, 0, 8, 1)),
        3: [rectangle(1, 3, 2, 2), rectangle(5, 14, 2, 2), rectangle(17, 14, 2, 2)],
        4: [...facing(rectangle(11, 1, 1, 3)), ...facing(rectangle(17, 7, 1, 3))],
        6: [
          ...facing(rectangle(6, 17, 2, 1)),
          ...facing(rectangle(7, 5, 1, 2)),
          ...facing(rectangle(3, 9, 1, 2)),
        ],
        12: [
          rectangle(5, 2, 1, 1),
          rectangle(17, 15, 1, 1),
          rectangle(19, 8, 1, 1),
          rectangle(9, 17, 1, 1),
          rectangle(8, 12, 1, 1),
          rectangle(3, 16, 1, 1),
        ].flatMap(facing),
      },
    };
  },
};
