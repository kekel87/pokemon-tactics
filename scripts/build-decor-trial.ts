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
import type {
  DecorCell,
  DecorEdge,
  DecorProp,
  DecorScene,
} from "../packages/render-babylon/src/decor-stage.js";
import type { VoxelModel } from "./voxel-model.js";
import { bollard, catchOfTheDay, HARBOUR, STREET } from "./voxel-props/facades.js";
import { FURNITURE } from "./voxel-props/furniture.js";
import {
  divingBlock,
  fallWall,
  GYM_BASE,
  GYM_CAP,
  GYM_CELLS,
  glassWall,
  gymFloor,
  isPool,
  lifebuoy,
  STAND_DEPTH,
  stand,
} from "./voxel-props/gym.js";
import {
  controlDesk,
  drums,
  HIDEOUT_CAP,
  HIDEOUT_CELLS,
  hideoutCrates,
  hideoutFloor,
  lockerWall,
  screenWall,
  tubeWall,
  vaultWall,
} from "./voxel-props/hideout.js";
import {
  careBase,
  careCounter,
  careFloor,
  careStep,
  careWall,
  doorWall,
  mapWall,
  pottedPlant,
  ROOM_CELLS,
  restWall,
  roomBase,
  STEP_HEIGHT,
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

/** The cells within `reach` steps of one, less those where something stands. */
function around(
  { x, y }: DecorCell,
  reach: number,
  {
    width,
    height,
    isTaken,
  }: { width: number; height: number; isTaken: (cell: DecorCell) => boolean },
): DecorCell[] {
  return Array.from({ length: width * height }, (_, index) => ({
    x: index % width,
    y: Math.floor(index / width),
  })).filter((cell) => {
    const steps = Math.abs(cell.x - x) + Math.abs(cell.y - y);
    return steps > 0 && steps <= reach && !isTaken(cell);
  });
}

/** What a turn would light: the moves of the first fighter, the reach of the second. */
function marksOf(
  sprites: DecorScene["sprites"],
  props: readonly DecorCell[],
  [mover, attacker]: readonly [number, number],
  { x: left, y: top, width, height }: DecorScene["arena"],
): DecorScene["marks"] {
  const isTaken = (cell: DecorCell): boolean =>
    cell.x < left ||
    cell.y < top ||
    [...sprites, ...props].some(({ x, y }) => Math.round(x) === cell.x && Math.round(y) === cell.y);
  const size = { width: left + width, height: top + height, isTaken };
  const [from, target] = [sprites[mover], sprites[attacker]];
  return {
    move: from === undefined ? [] : around(from, 3, size),
    attack: target === undefined ? [] : around(target, 2, { ...size, isTaken: () => false }),
  };
}

type Bare = Omit<DecorScene, "marks">;

const [ACROSS, AWAY] = ROOM_CELLS;
const room: Bare = {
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
    { url: modelUrl("marche", careStep), x: 0, y: 7 },
    { url: modelUrl("terminal", terminal), x: 0, y: 2 },
    { url: modelUrl("canape", sofa), x: 9.5, y: 0, turns: 1 },
    { url: modelUrl("canape", sofa), x: 9.5, y: 13, turns: 3 },
    { url: modelUrl("plante", pottedPlant), x: 0, y: 0 },
    { url: modelUrl("plante", pottedPlant), x: 0, y: 13 },
    { url: modelUrl("plante", pottedPlant), x: 11, y: 0 },
    { url: modelUrl("plante", pottedPlant), x: 11, y: 13 },
  ],
  sprites: [
    { id: "chansey", x: 0, y: 7, team: 1, turns: 0, lift: STEP_HEIGHT / 24 },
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
const street: Bare = {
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

/** Four walls on a floor of its own: what the rooms have in common. */
function roomSides(
  cap: number,
  walls: Readonly<Record<DecorEdge, readonly [id: string, build: () => VoxelModel]>>,
): DecorScene["sides"] {
  return EDGES.map(([edge]) => ({
    edge,
    url: modelUrl(...walls[edge]),
    keep: cap,
    offset: 0,
  }));
}
function roomGround(
  id: string,
  [across, away]: readonly [number, number],
  floor: () => VoxelModel,
  base: () => VoxelModel,
): DecorProp[] {
  const middle = { x: (away - 1) / 2, y: (across - 1) / 2 };
  return [
    { url: modelUrl(`sol-${id}`, floor), ...middle, lift: -1 / 24 + 0.005 },
    { url: modelUrl(`socle-${id}`, base), ...middle },
  ];
}

const [HIDEOUT_ACROSS, HIDEOUT_AWAY] = HIDEOUT_CELLS;
const hideout: Bare = {
  map: createFlatMap({
    id: "repaire",
    name: "Repaire",
    width: HIDEOUT_AWAY,
    height: HIDEOUT_ACROSS,
    blockId: "paving",
  }),
  arena: { x: 0, y: 0, width: HIDEOUT_AWAY, height: HIDEOUT_ACROSS },
  relief: 2.8,
  sides: roomSides(HIDEOUT_CAP, {
    "x-min": ["repaire-ecrans", screenWall],
    "y-min": ["repaire-porte", vaultWall],
    "x-max": ["repaire-cuves", tubeWall],
    "y-max": ["repaire-casiers", lockerWall],
  }),
  props: [
    ...roomGround("repaire", HIDEOUT_CELLS, hideoutFloor, () =>
      roomBase(HIDEOUT_CELLS, ["#8d8896", "#4a4560", "#38344c"]),
    ),
    { url: modelUrl("pupitre", controlDesk), x: 1, y: 6.5, turns: 2 },
    { url: modelUrl("pupitre", controlDesk), x: 1, y: 4.5, turns: 2 },
    { url: modelUrl("caisses-repaire", hideoutCrates), x: 11, y: 0 },
    { url: modelUrl("caisses-repaire", hideoutCrates), x: 10, y: 0, turns: 1 },
    { url: modelUrl("caisses-repaire", hideoutCrates), x: 3, y: 9, turns: 2 },
    { url: modelUrl("futs", drums), x: 0, y: 11 },
    { url: modelUrl("futs", drums), x: 8, y: 3, turns: 1 },
    { url: modelUrl("futs", drums), x: 11, y: 11, turns: 2 },
  ],
  sprites: [
    { id: "trainer-red", x: 5, y: 1, team: 0, turns: 0 },
    { id: "pikachu", x: 5, y: 4, team: 0, turns: 0 },
    { id: "koffing", x: 6, y: 8, team: 1, turns: 1 },
    { id: "charizard", x: 8, y: 5, team: 0, turns: 0 },
    { id: "arbok", x: 3, y: 7, team: 1, turns: 1 },
    { id: "raticate", x: 9, y: 9, team: 1, turns: 1 },
  ],
};

const [GYM_ACROSS, GYM_AWAY] = GYM_CELLS;
const pool = createFlatMap({
  id: "arene-eau",
  name: "Arène Eau",
  width: GYM_AWAY,
  height: GYM_ACROSS,
  blockId: "paving",
});
const gym: Bare = {
  map: {
    ...pool,
    columns: pool.columns.map((_, index) => [
      isPool(index % GYM_AWAY, Math.floor(index / GYM_AWAY)) ? "water" : "paving",
    ]),
  },
  arena: { x: 0, y: 0, width: GYM_AWAY, height: GYM_ACROSS },
  relief: 3,
  margin: 0.8,
  sides: roomSides(GYM_CAP, {
    "x-min": ["gradins-1", () => stand(1)],
    "y-min": ["arene-entree", glassWall],
    "x-max": ["gradins-2", () => stand(2)],
    "y-max": ["arene-cascade", fallWall],
  }),
  props: [
    ...roomGround("arene", GYM_CELLS, gymFloor, () => roomBase(GYM_CELLS, GYM_BASE, STAND_DEPTH)),
    { url: modelUrl("plot", divingBlock), x: 2, y: 2, turns: 0 },
    { url: modelUrl("plot", divingBlock), x: 2, y: 11, turns: 0 },
    { url: modelUrl("plot", divingBlock), x: 9, y: 3, turns: 2 },
    { url: modelUrl("plot", divingBlock), x: 9, y: 10, turns: 2 },
    { url: modelUrl("bouee", lifebuoy), x: 0, y: 0 },
    { url: modelUrl("bouee", lifebuoy), x: 11, y: 13, turns: 2 },
  ],
  sprites: [
    { id: "trainer-red", x: 6, y: 1, team: 0, turns: 0 },
    { id: "pikachu", x: 4, y: 5, team: 0, turns: 0 },
    { id: "starmie", x: 7, y: 9, team: 1, turns: 1 },
    { id: "bulbasaur", x: 7, y: 5, team: 0, turns: 0 },
    { id: "psyduck", x: 5, y: 10, team: 1, turns: 1 },
    { id: "gyarados", x: 4, y: 12, team: 1, turns: 1 },
  ],
};

const HARBOUR_SIDE = 14;
/** The quay stops at this row; one jetty goes on over the water. */
const QUAY_END = 8;
function harbourBlock(x: number, y: number): string {
  if (x > QUAY_END) {
    const isJetty = y >= 6 && y <= 7 && x <= 12;
    return isJetty ? "wood" : x > 11 || y < 2 || y > 11 ? "deep-water" : "water";
  }
  return x === QUAY_END ? "wood" : x === 1 || y === 1 || y === 12 ? "path" : "paving";
}
const sea = createFlatMap({
  id: "port",
  name: "Port",
  width: HARBOUR_SIDE,
  height: HARBOUR_SIDE,
  blockId: "paving",
});
const harbour: Bare = {
  map: {
    ...sea,
    columns: sea.columns.map((_, index) => [
      harbourBlock(index % HARBOUR_SIDE, Math.floor(index / HARBOUR_SIDE)),
    ]),
  },
  arena: { x: 1, y: 1, width: HARBOUR_SIDE - 2, height: HARBOUR_SIDE - 2 },
  relief: 4,
  sides: EDGES.map(([edge, side]) => ({
    edge,
    url: modelUrl(`port-${side.toLowerCase()}`, HARBOUR[side].front),
    keep: 0,
    offset: -0.5,
  })),
  props: [
    ...EDGES.map(([edge, side]) => ({
      url: modelUrl(`port-pied-${side.toLowerCase()}`, HARBOUR[side].foot),
      x: edge === "x-min" ? 0 : edge === "x-max" ? HARBOUR_SIDE - 1 : MIDDLE,
      y: edge === "y-min" ? 0 : edge === "y-max" ? HARBOUR_SIDE - 1 : MIDDLE,
      turns: FEET_TURNS[edge],
      ...(side === "farRight" ? { lift: -0.25 } : {}),
    })),
    { url: modelUrl("peche", catchOfTheDay), x: 2, y: 6 },
    { url: modelUrl("peche", catchOfTheDay), x: 7, y: 10, turns: 1 },
    { url: modelUrl("peche", catchOfTheDay), x: 5, y: 2, turns: 2 },
    { url: modelUrl("bollard", bollard), x: 8, y: 3 },
    { url: modelUrl("bollard", bollard), x: 8, y: 9 },
    kept("lampadaire", 1, 6),
    kept("palmier", 1, 12),
    kept("banc", 4, 4, 0),
  ],
  sprites: [
    { id: "trainer-red", x: 2, y: 8, team: 0, turns: 0 },
    { id: "pikachu", x: 5, y: 5, team: 0, turns: 0 },
    { id: "machamp", x: 7, y: 8, team: 1, turns: 1 },
    { id: "ivysaur", x: 4, y: 9, team: 0, turns: 0 },
    { id: "tentacool", x: 10, y: 4, team: 1, turns: 1 },
    { id: "krabby", x: 10, y: 7, team: 1, turns: 1 },
  ],
};

/** The scene, and the cells the second and third fighters would light. */
function withMarks(bare: Bare): DecorScene {
  return { ...bare, marks: marksOf(bare.sprites, bare.props.slice(2), [1, 2], bare.arena) };
}

const SCENES = [
  {
    id: "interieur",
    name: "Intérieur de Centre Pokémon",
    place: "Le lieu : l'intérieur du Centre Pokémon d'une petite ville de Kanto, 12 × 14 cases.",
    intent:
      "Ce que je cherche : se sentir dans une pièce sans que les murs cachent le combat. Les deux du fond sont pleins, ceux de devant s'enfoncent dans le sol.",
    view: withMarks(room),
  },
  {
    id: "rue",
    name: "Rue de village",
    place:
      "Le lieu : la place d'un village de Kanto, 12 × 12 cases jouables entre quatre rangées de façades.",
    intent:
      "Ce que je cherche : des maisons à la taille des dresseurs, sans perdre de place : une façade n'occupe qu'une case, hors du terrain.",
    view: withMarks(street),
  },
  {
    id: "repaire",
    name: "Repaire",
    place:
      "Le lieu : un repaire sous terre, comme celui d'Acajou, à Johto (14 combats). 12 × 12 cases.",
    intent:
      "Ce que je cherche : l'inverse du Centre Pokémon. Des murs sombres et des écrans, mais un sol clair pour lire les cases.",
    view: withMarks(hideout),
  },
  {
    id: "arene",
    name: "Arène Eau",
    place:
      "Le lieu : une Arène de type Eau, comme celle d'Azuria, à Kanto. 12 × 14 cases, deux bassins.",
    intent:
      "Ce que je cherche : un match devant du public. Les gradins sont hors du terrain et s'enfoncent comme un mur.",
    view: withMarks(gym),
  },
  {
    id: "port",
    name: "Port",
    place:
      "Le lieu : les quais d'une ville de bord de mer, comme Poivressel, à Hoenn. 12 × 12 cases, dont l'eau.",
    intent:
      "Ce que je cherche : une ville ouverte d'un côté. Les façades tiennent la terre, des bateaux tiennent le large ; leurs voiles se baissent quand elles gênent.",
    view: withMarks(harbour),
  },
];
writeFileSync(resolve(OUTPUT, "scenes.json"), JSON.stringify(SCENES));
