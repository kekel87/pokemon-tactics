#!/usr/bin/env tsx
/**
 * build-decor-trial : dessine l'intérieur et la rue d'essai dans `essai/interieurs/modeles/`, avec
 * leurs scènes (`scenes.json`).
 *
 *   ./node_modules/.bin/tsx scripts/build-decor-trial.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createFlatMap } from "../packages/data/src/custom-map/custom-map.js";
import type { DecorProp, DecorScene } from "../packages/render-babylon/src/decor-stage.js";
import type { VoxelModel } from "./voxel-model.js";
import { STREET } from "./voxel-props/facades.js";
import { FURNITURE } from "./voxel-props/furniture.js";
import {
  careBase,
  careCounter,
  careFloor,
  careWall,
  doorWall,
  mapWall,
  pottedPlant,
  ROOM_CELLS,
  restWall,
  sofa,
  terminal,
  WALL_CAP,
} from "./voxel-props/interior.js";
import type { Prop } from "./voxel-props/kit.js";
import { PLANTS } from "./voxel-props/plants.js";
import { TREES } from "./voxel-props/trees.js";

const OUTPUT = resolve(import.meta.dirname, "../essai/interieurs/modeles");
mkdirSync(OUTPUT, { recursive: true });
const written = new Set<string>();

/** Writes a model once, and gives its address. */
function modelUrl(id: string, build: () => VoxelModel, isSwaying = false): string {
  if (!written.has(id)) {
    written.add(id);
    const glb = build().toGlb({ isSwaying });
    writeFileSync(resolve(OUTPUT, `${id}.glb`), glb);
    console.log(id, `${Math.round(glb.length / 1024)} Ko`);
  }
  return `/modeles/${id}.glb`;
}

const KEPT: readonly Prop[] = [...TREES, ...PLANTS, ...FURNITURE];

/** One of the props already judged. */
function kept(id: string, x: number, y: number, turns = 0): DecorProp {
  const prop = KEPT.find((candidate) => candidate.id === id);
  if (prop === undefined) {
    throw new Error(`Objet inconnu : ${id}`);
  }
  const { wind, build } = prop;
  return {
    url: modelUrl(id, build, wind !== undefined),
    x,
    y,
    turns,
    ...(wind === undefined ? {} : { wind }),
  };
}

const [ACROSS, AWAY] = ROOM_CELLS;
const room: DecorScene = {
  map: createFlatMap({
    id: "interieur",
    name: "Centre Pokémon",
    width: AWAY,
    height: ACROSS,
    blockId: "paving",
  }),
  arena: { x: 0, y: 0, width: AWAY, height: ACROSS },
  relief: 2.6,
  sides: [
    { edge: "x-min", url: modelUrl("mur-soins", careWall), keep: WALL_CAP, offset: 0 },
    { edge: "y-min", url: modelUrl("mur-entree", doorWall), keep: WALL_CAP, offset: 0 },
    { edge: "x-max", url: modelUrl("mur-carte", mapWall), keep: WALL_CAP, offset: 0 },
    { edge: "y-max", url: modelUrl("mur-repos", restWall), keep: WALL_CAP, offset: 0 },
  ],
  props: [
    {
      url: modelUrl("sol-soins", careFloor),
      x: (AWAY - 1) / 2,
      y: (ACROSS - 1) / 2,
      lift: -1 / 24 + 0.005,
    },
    { url: modelUrl("socle-soins", careBase), x: (AWAY - 1) / 2, y: (ACROSS - 1) / 2 },
    { url: modelUrl("comptoir", careCounter), x: 1, y: 7 },
    { url: modelUrl("terminal", terminal), x: 0, y: 2 },
    { url: modelUrl("canape", sofa), x: 9.5, y: 0, turns: 1 },
    { url: modelUrl("canape", sofa), x: 9.5, y: 13, turns: 3 },
    { url: modelUrl("plante", pottedPlant), x: 0, y: 0 },
    { url: modelUrl("plante", pottedPlant), x: 0, y: 13 },
    { url: modelUrl("plante", pottedPlant), x: 11, y: 0 },
    { url: modelUrl("plante", pottedPlant), x: 11, y: 13 },
  ],
  sprites: [
    { id: "chansey", x: 0, y: 6, team: 1, turns: 0 },
    { id: "trainer-red", x: 5, y: 1, team: 0, turns: 0 },
    { id: "pikachu", x: 5, y: 4, team: 0, turns: 0 },
    { id: "bulbasaur", x: 7, y: 5, team: 0, turns: 0 },
    { id: "snorlax", x: 5, y: 10, team: 1, turns: 1 },
    { id: "jigglypuff", x: 8, y: 9, team: 1, turns: 1 },
  ],
};

const SIDE = 14;
const meadow = createFlatMap({
  id: "rue",
  name: "Rue de village",
  width: SIDE,
  height: SIDE,
  blockId: "grass",
});
/** A paved square, the dirt street that crosses it, and a dirt strip along the fronts. */
function streetBlock(x: number, y: number): string {
  const isSquare = x >= 4 && x <= 9 && y >= 4 && y <= 9;
  if (isSquare) {
    return "paving";
  }
  const isStreet = (x >= 6 && x <= 7) || (y >= 6 && y <= 7);
  const isStrip = x === 1 || y === 1 || x === SIDE - 2 || y === SIDE - 2;
  return isStreet || isStrip ? "path" : "grass";
}
const EDGES = [
  ["x-min", "left"],
  ["y-min", "right"],
  ["x-max", "farRight"],
  ["y-max", "farLeft"],
] as const;
const FEET_TURNS = { "x-min": 0, "y-min": 1, "x-max": 2, "y-max": 3 } as const;
const MIDDLE = (SIDE - 1) / 2;
const street: DecorScene = {
  map: {
    ...meadow,
    columns: meadow.columns.map((_, index) => [
      streetBlock(index % SIDE, Math.floor(index / SIDE)),
    ]),
  },
  arena: { x: 1, y: 1, width: SIDE - 2, height: SIDE - 2 },
  relief: 4,
  sides: EDGES.map(([edge, side]) => ({
    edge,
    url: modelUrl(`rue-${side.toLowerCase()}`, STREET[side].front),
    keep: 0,
    offset: -0.5,
  })),
  props: [
    ...EDGES.map(([edge, side]) => ({
      url: modelUrl(`pied-${side.toLowerCase()}`, STREET[side].foot),
      x: edge === "x-min" ? 0 : edge === "x-max" ? SIDE - 1 : MIDDLE,
      y: edge === "y-min" ? 0 : edge === "y-max" ? SIDE - 1 : MIDDLE,
      turns: FEET_TURNS[edge],
    })),
    kept("fontaine", 6.5, 6.5),
    kept("banc", 4, 8, 0),
    kept("banc", 8, 4, 1),
    kept("arbre-rond", 3, 3),
    kept("arbre-fleurs", 10, 3),
    kept("arbre-petit", 3, 10),
    kept("arbre-rond", 10, 10),
    kept("lampadaire", 4, 9),
    kept("lampadaire", 9, 4),
    kept("buisson", 2, 11),
    kept("buisson", 11, 4),
    kept("puits", 11, 9),
  ],
  sprites: [
    { id: "trainer-red", x: 1, y: 3, team: 0, turns: 0 },
    { id: "pikachu", x: 5, y: 5, team: 0, turns: 0 },
    { id: "squirtle", x: 8, y: 5, team: 0, turns: 0 },
    { id: "eevee", x: 5, y: 9, team: 1, turns: 2 },
    { id: "machamp", x: 9, y: 7, team: 1, turns: 2 },
  ],
};

const SCENES = [
  {
    id: "interieur",
    name: "Intérieur de Centre Pokémon",
    place: "Le lieu : l'intérieur du Centre Pokémon d'une petite ville de Kanto, 12 × 14 cases.",
    intent:
      "Ce que je cherche : se sentir dans une pièce sans que les murs cachent le combat. Les deux du fond sont pleins, ceux de devant s'enfoncent dans le sol.",
    view: room,
  },
  {
    id: "rue",
    name: "Rue de village",
    place:
      "Le lieu : la place d'un village de Kanto, 12 × 12 cases jouables entre quatre rangées de façades.",
    intent:
      "Ce que je cherche : des maisons à la taille des dresseurs, sans perdre de place : une façade n'occupe qu'une case, hors du terrain.",
    view: street,
  },
];
writeFileSync(resolve(OUTPUT, "scenes.json"), JSON.stringify(SCENES));
