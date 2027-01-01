import { VoxelModel } from "../../../voxel-model.js";
import { grain, type Prop } from "../../../voxel-props/kit.js";
import { type Ground, isScattered, kit, type MapSheet, rectangle } from "../../map-kit.js";

const [WIDTH, HEIGHT] = [15, 16];

/** The grass that hangs over the ledge, so that the step reads as one to jump down. */
function lip(): VoxelModel {
  const model = new VoxelModel();
  for (let x = -12; x < 12; x++) {
    const wave = Math.sin((x + 12) * 0.52) * 1.4;
    const back = -7 + Math.round(wave);
    const front = -14 + Math.round(grain(x >> 1, 3, 5) * 1.6);
    for (let y = front; y <= back; y++) {
      const top = y < -10 ? 2 : 1;
      model.box([x, y, 0], [x, y, top], y < -11 ? "#93cc55" : y < -9 ? "#74bb4c" : "#58a647");
    }
  }
  return model;
}

const LIP: Prop = {
  id: "route-de-campagne-rebord",
  name: "Rebord herbu",
  family: "Terrain",
  note: "",
  footprint: [1, 1],
  height: 0,
  stand: "on",
  build: lip,
};

/** The mill of the kit with its sails, at rest: a map only draws the part that stands still. */
function millAtRest(): VoxelModel {
  const { build, turning } = kit("moulin");
  const model = build(0);
  const sails = turning?.();
  for (const [x, y, z] of sails?.positions() ?? []) {
    model.set(x, y, z, sails?.colorAt(x, y, z) ?? "#ffffff");
  }
  return model;
}

const MILL_AT_REST: Prop = {
  id: "route-de-campagne-moulin",
  name: "Moulin",
  family: "Bâtiments",
  note: "",
  footprint: [2, 2],
  height: 4,
  build: millAtRest,
};

/** Where the middle of the road is: it comes in on the right and leaves on the left. */
function roadAt(y: number): number {
  const share = Math.max(0, Math.min(1, y / (HEIGHT - 1)));
  return 8 + 2.7 * Math.cos(share * Math.PI);
}
const isRoad = (x: number, y: number): boolean => Math.abs(x + 0.5 - roadAt(y)) < 1.15;

/** Fields on the right of the road, behind their fence. */
const isField = (x: number, y: number): boolean =>
  x >= WIDTH + 2 && y >= 1 && y <= 14 && y !== 7 && y !== 8;

const MILL = { x: -6, y: 7 };
/** A round hill rises behind the ledge, uneven at its foot. */
function hillAt(x: number, y: number): number {
  if (x >= 0) {
    return 2;
  }
  const uneven = Math.sin(x * 1.3 + y * 0.7) * 0.7 + Math.sin(y * 1.1) * 0.5;
  const round = Math.round(8.2 - Math.hypot((x + 5) * 0.9, y - 6.5) + uneven);
  // Never far above the ledge next to it: seen from behind, the hill would hide the grass there.
  return 2 + Math.max(0, Math.min(5, 1 - x, round));
}

/** A wooded hill on the side of the ledge, open fields on the other, and the road goes on. */
function country(x: number, y: number, distance: number): Ground {
  if ((y < 0 || y >= HEIGHT) && isRoad(x, y)) {
    return { block: "path", halves: 2 };
  }
  if (isField(x, y)) {
    const crop = y < 7 ? "tournesols" : "herbes-seches";
    return { block: "packed-dirt", halves: 2, object: { prop: kit(crop) } };
  }
  if (x === WIDTH + 1 && y >= 1 && y <= 14) {
    const isGap = y === 7 || y === 8;
    return {
      block: isGap ? "path" : "grass",
      halves: 2,
      ...(isGap ? {} : { object: { prop: kit("cloture"), turns: 1 } }),
    };
  }
  if (x > WIDTH && (y === 7 || y === 8)) {
    return { block: "path", halves: 2 };
  }
  const ground = { block: "grass", halves: hillAt(x, y) };
  // The mill has the top of the hill for itself.
  if (Math.hypot(x - MILL.x - 0.5, y - MILL.y + 0.5) < 2.2) {
    return ground;
  }
  if (distance >= 1.5 && isScattered(x, y, 1, 4)) {
    const tree = grain(x, y, 6) > 0.45 ? "arbre-rond" : "arbre-large";
    return { ...ground, object: { prop: kit(tree) } };
  }
  return isScattered(x, y, 1, 11)
    ? { ...ground, object: { prop: kit(grain(x, y, 2) > 0.35 ? "buisson" : "fleurs") } }
    : ground;
}

const POND = new Set(["10,6", "11,6", "12,6", "10,7", "11,7", "12,7", "13,7"]);
/** The ledge, the pond and what grows are the same for both camps: the lower half is a reflection. */
const across = (y: number): number => Math.min(y, HEIGHT - 1 - y);
const isPond = (x: number, y: number): boolean => POND.has(`${x},${across(y)}`);

const OUTLINE = [3, 1, 0, 0, 0, 0, 0, 0];
const isOut = (x: number, y: number): boolean => {
  const cut = OUTLINE[across(y)] ?? 0;
  return x < cut || x >= WIDTH - cut;
};

const drawn = (pick: (x: number, y: number) => string): string[] =>
  Array.from({ length: HEIGHT }, (_, y) =>
    Array.from({ length: WIDTH }, (__, x) => pick(x, y)).join(""),
  );
const reflected = (half: readonly string[]): string[] => [...half, ...[...half].reverse()];

export const sheet: MapSheet = {
  id: "route-de-campagne",
  name: "Route de campagne",
  region: "Lieux communs",
  isShipped: true,
  place: "Partout entre deux villes.",
  intent:
    "Un chemin de terre entre les hautes herbes, qui passe au pied d'un rebord et au bord d'une mare. On file tout droit à découvert, on contourne la mare dans les herbes, ou on monte sur le rebord par un bout pour sauter où l'on veut.",
  cast: [
    ["pidgey", 7, 4, 1, "south"],
    ["rattata", 9, 5, 1, "south"],
    ["mankey", 3, 6, 1, "south"],
    ["pikachu", 7, 11, 0, "north"],
    ["bulbasaur", 6, 9, 0, "north"],
    ["squirtle", 10, 10, 0, "north"],
  ],
  draw: () => ({
    margin: 7,
    around: country,
    grounds: drawn((x, y) => (isOut(x, y) ? " " : isPond(x, y) ? "w" : isRoad(x, y) ? "p" : "g")),
    heights: reflected([
      "222222222222222",
      "222222222222222",
      "222222222222332",
      "222222222222332",
      "333322222222222",
      "444432222222222",
      "444442222222222",
      "444442222222222",
    ]),
    objects: [
      "   h........   ",
      " Thh.......ht. ",
      "hhhf.......hhhT",
      "hh..........b.h",
      "............hhh",
      "ht.....b...hhh.",
      "hh..lh.......rh",
      "T.h.lhh...n...h",
      "h...lhh....n..h",
      "hh..lh........h",
      "Th......b..rhhh",
      "...........hh.h",
      "hh..........h.h",
      "hhhr.......hhht",
      " thh.......hT. ",
      "   .........   ",
    ],
    scenery: [{ prop: MILL_AT_REST, ...MILL, turns: 1 }],
    legend: {
      h: { prop: kit("herbes"), isTallGrass: true },
      l: { prop: LIP, turns: 1 },
      n: { prop: kit("nenuphars") },
      T: { prop: kit("arbre-rond") },
      t: { prop: kit("arbre-petit") },
      b: { prop: kit("buisson") },
      r: { prop: kit("rocher-mousse") },
      f: { prop: kit("panneau") },
    },
    spawns: { 2: [rectangle(4, 0, 6, 2), rectangle(5, 14, 6, 2)] },
  }),
};
