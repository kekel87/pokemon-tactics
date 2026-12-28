import { VoxelModel } from "../../../voxel-model.js";
import { grain, type Prop } from "../../../voxel-props/kit.js";
import { type Ground, kit, type MapSheet } from "../../map-kit.js";
import {
  type Cottage,
  cottage,
  GREEN_TILES,
  OCHRE_TILES,
  RED_TILES,
  type Tones,
} from "../../street-kit.js";
import { STREET_HEIGHT, STREET_WIDTH, street } from "./rue-ecorcia.js";

const ID = "rue-ecorcia-toits";
const BARK_TILES: Tones = ["#5f4130", "#8a5f43", "#b98a5e"];
const [LONG, DEEP] = [4, 2];

/** A front and its mirror, back to back: a whole house, to be seen from any side. */
function house(look: Cottage): VoxelModel {
  const halfOf = (drawn: Cottage): VoxelModel => {
    const half = new VoxelModel();
    cottage(half, (-LONG * 24) / 2, LONG, drawn);
    return half;
  };
  const model = new VoxelModel();
  const front = halfOf(look);
  const { chimney: _, ...withoutChimney } = look;
  const back = halfOf(withoutChimney);
  for (const [half, place] of [
    [back, (y: number) => 11 - y],
    [front, (y: number) => y - 12],
  ] as const) {
    for (const [x, y, z] of half.positions()) {
      const color = half.colorAt(x, y, z);
      if (color !== undefined) {
        model.set(x, place(y), z, color);
      }
    }
  }
  return model;
}

const houseProp = (name: string, look: Cottage): Prop => ({
  id: `${ID}-maison-${name}`,
  name: "Maison",
  family: "Façades",
  note: "",
  footprint: [LONG, DEEP],
  height: 4,
  build: () => house(look),
});

const PLASTER = ["#f6e8c9", "#e2cda6"] as const;
const [OCHRE, RED, BARK, GREEN] = [
  houseProp("ocre", {
    roof: OCHRE_TILES,
    plaster: PLASTER,
    storeys: 2,
    door: 14,
    doorColor: "#7d5236",
    windows: [58],
    chimney: 70,
  }),
  houseProp("rouge", {
    roof: RED_TILES,
    plaster: PLASTER,
    door: 56,
    doorColor: "#4f83bb",
    windows: [18],
    chimney: 20,
  }),
  houseProp("ecorce", {
    roof: BARK_TILES,
    plaster: PLASTER,
    storeys: 2,
    door: 36,
    doorColor: "#a8363a",
    windows: [12, 66],
  }),
  houseProp("verte", {
    roof: GREEN_TILES,
    plaster: PLASTER,
    door: 14,
    doorColor: "#7d5236",
    windows: [58],
    chimney: 64,
  }),
];

/** First cell of each house, its left and bottom one, on the row behind the fronts. */
const NORTH = -3;
const SOUTH = STREET_HEIGHT + 3;
const WEST = -4;
const EAST = STREET_WIDTH + 2;
const HOUSES = [
  { prop: OCHRE, x: 0, y: NORTH, turns: 0 },
  { prop: GREEN, x: 5, y: NORTH, turns: 0 },
  { prop: BARK, x: 10, y: NORTH, turns: 0 },
  { prop: RED, x: 15, y: NORTH, turns: 0 },
  { prop: RED, x: 1, y: SOUTH, turns: 2 },
  { prop: OCHRE, x: 6, y: SOUTH, turns: 2 },
  { prop: GREEN, x: 11, y: SOUTH, turns: 2 },
  { prop: BARK, x: 16, y: SOUTH, turns: 2 },
  { prop: BARK, x: WEST, y: 4, turns: 1 },
  { prop: GREEN, x: WEST, y: 10, turns: 1 },
  { prop: OCHRE, x: EAST, y: 4, turns: 3 },
  { prop: RED, x: EAST, y: 10, turns: 3 },
];

const isBuilt = (x: number, y: number): boolean =>
  HOUSES.some((home) => {
    const [wide, deep] = home.turns % 2 === 0 ? [LONG, DEEP] : [DEEP, LONG];
    return x >= home.x && x < home.x + wide && y <= home.y && y > home.y - deep;
  });

/** The village goes on: a lane behind the fronts, a second row of houses, trees between and behind. */
function village(x: number, y: number, distance: number): Ground {
  if (distance <= 1.5 || isBuilt(x, y)) {
    return { block: "packed-dirt", halves: 2 };
  }
  const tree = grain(x, y, 5) > 0.6 ? "arbre-large" : "arbre-rond";
  return {
    block: "grass",
    halves: 2,
    object: { prop: kit(grain(x, y, 9) > 0.35 ? tree : "buisson") },
  };
}

export const sheet: MapSheet = {
  id: ID,
  name: "Rue d'Écorcia, essai toits",
  region: "Johto",
  place: "Essai du 28/12 : le même village, une deuxième rangée de maisons derrière la première.",
  intent:
    "Ne plus voir de terrain vide derrière les façades : le village continue, toit après toit.",
  ...street(ID, { margin: 6, around: village, scenery: HOUSES }),
};
