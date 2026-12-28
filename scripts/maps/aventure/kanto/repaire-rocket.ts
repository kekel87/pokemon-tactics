import type { VoxelModel } from "../../../voxel-model.js";
import {
  controlDesk,
  HIDEOUT_CAP,
  hideoutCrates,
  lockerWall,
  screenWall,
  tubeWall,
  vaultWall,
} from "../../../voxel-props/hideout.js";
import type { Prop } from "../../../voxel-props/kit.js";
import { halfTurn, type MapSheet, rectangle } from "../../map-kit.js";

const own = (
  name: string,
  id: string,
  height: number,
  build: () => VoxelModel,
  footprint: Prop["footprint"] = [1, 1],
): Prop => ({
  id: `repaire-rocket-${id}`,
  name,
  family: "Repaire",
  note: "",
  footprint,
  height,
  build,
});

const DESK = own("Pupitre", "pupitre", 1, controlDesk, [2, 1]);
const CRATES = own("Caisses", "caisses", 1, hideoutCrates);
const wall = (name: string, id: string, build: () => VoxelModel) => ({
  prop: own(name, id, 3, build),
  keep: HIDEOUT_CAP,
  offset: 0,
});

export const sheet: MapSheet = {
  id: "repaire-rocket",
  isShipped: true,
  name: "Repaire Rocket",
  region: "Kanto",
  place: "Sous le Casino de Céladopole.",
  intent:
    "Un sous-sol blindé, des machines contre les murs et des caisses pour couper les lignes de tir. Sert surtout d'essai d'intérieur : le mur entre toi et la salle se baisse quand tu tournes.",
  cast: [
    ["pikachu", 5, 2, 1, "south"],
    ["charizard", 8, 3, 1, "south"],
    ["koffing", 6, 9, 0, "north"],
    ["arbok", 3, 8, 0, "north"],
  ],
  draw: () => ({
    heights: halfTurn(Array.from({ length: 6 }, () => "222222222222")),
    grounds: halfTurn([
      "CCCCCCCCCCCC",
      "CVVVVVVVVVVC",
      "CVVVVVVVVVVC",
      "CVVCCCCCCVVC",
      "CVVCCCCCCVVC",
      "CVVCCCCCCVVC",
    ]),
    // Written whole: half a turn would leave the desks, two cells long, one cell off.
    objects: [
      "..........cc",
      "...........c",
      "............",
      "..c.........",
      ".........c..",
      ".d..........",
      "............",
      "..c.......d.",
      ".........c..",
      "............",
      "c...........",
      "cc..........",
    ],

    legend: { c: { prop: CRATES }, d: { prop: DESK, turns: 1 } },
    spawns: { 2: [rectangle(3, 10, 6, 2), rectangle(3, 0, 6, 2)] },
    walls: {
      "x-min": wall("Mur d'écrans", "ecrans", screenWall),
      "y-min": wall("Porte blindée", "porte", vaultWall),
      "x-max": wall("Mur de cuves", "cuves", tubeWall),
      "y-max": wall("Casiers", "casiers", lockerWall),
    },
  }),
};
