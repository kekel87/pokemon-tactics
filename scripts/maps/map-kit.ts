import {
  type CustomMap,
  findBlock,
  type MapDecoration,
  type MapEdge,
  type MapProp,
  type MapSurroundings,
  type PropKind,
  propKindOf,
  type SpawnTeamCount,
  type SpawnZones,
} from "../../packages/data/src/index.js";
import { BUILDINGS } from "../voxel-props/buildings.js";
import { FURNITURE } from "../voxel-props/furniture.js";
import { ARENA, GYMS } from "../voxel-props/gyms.js";
import { grain, type Prop } from "../voxel-props/kit.js";
import { PIERS } from "../voxel-props/piers.js";
import { PLACES } from "../voxel-props/places.js";
import { PLANTS } from "../voxel-props/plants.js";
import { ROCKS } from "../voxel-props/rocks.js";
import { TREES } from "../voxel-props/trees.js";

/** What a map file exports: the card of the map, and how to draw it. */
export interface MapSheet {
  /** The name of its file, and what the remarks are kept under. */
  readonly id: string;
  readonly name: string;
  /** Only for a map of the Adventure: the ones of the Stadium have none. */
  readonly region?: string;
  readonly place: string;
  /** What it tries to show, and how it is meant to play. */
  readonly intent: string;
  /** The map of the game it would take the place of: the viewer compares both. */
  readonly replaces?: string;
  /** Written by `build-maps.ts` among the maps of the game, with its objects. */
  readonly isShipped?: true;
  readonly cast?: readonly CastMember[];
  readonly draw: () => MapDrawing;
}

/** A Pokemon to give the scale: species, cell, team from 0, and the way it looks. */
export type CastMember = readonly [
  pokemon: string,
  x: number,
  y: number,
  team: number,
  looks: "north" | "east" | "south" | "west",
];

export interface PlacedObject {
  readonly prop: Prop;
  /** Quarter turns; a plant, a tree or a rock turns by chance unless told otherwise. */
  readonly turns?: number;
  readonly isTallGrass?: true;
}

export interface Ground {
  readonly block: string;
  /** In half blocks. */
  readonly halves: number;
  readonly object?: PlacedObject | undefined;
}

/** Drawings of one size, a character per cell. The first cell is at the back of the first view. */
export interface MapDrawing {
  /** In half blocks. */
  readonly heights: readonly string[];
  /** Letters of `GROUNDS`; a space leaves the cell out of the map. */
  readonly grounds: readonly string[];
  /** Letters of `legend`; anything else is nothing. */
  readonly objects: readonly string[];
  readonly legend: Readonly<Record<string, PlacedObject>>;
  readonly spawns: Readonly<Partial<Record<SpawnTeamCount, SpawnZones>>>;
  /** Cells of scenery on each side. */
  readonly margin?: number;
  /** The scenery, cell by cell. `distance`: cells to the nearest playable one. Null: nothing. */
  readonly around?: (x: number, y: number, distance: number) => Ground | null;
  /** More objects of the scenery, anywhere outside of the map. */
  readonly scenery?: readonly (PlacedObject & { readonly x: number; readonly y: number })[];
  readonly walls?: Readonly<
    Partial<
      Record<MapEdge, { readonly prop: Prop; readonly keep: number; readonly offset: number }>
    >
  >;
}

const GROUNDS: Readonly<Record<string, string>> = {
  g: "grass",
  h: "tall-grass",
  p: "path",
  r: "rock",
  k: "brick",
  v: "paving",
  b: "wood",
  a: "sand",
  s: "snow",
  i: "ice",
  m: "magma",
  w: "water",
  W: "deep-water",
  q: "swamp",
  L: "lava",
  B: "weathered-wood",
  D: "dark-wood",
  V: "slab",
  C: "concrete",
  T: "tiling",
  G: "dry-grass",
  P: "packed-dirt",
  A: "wet-sand",
  R: "cave-rock",
  O: "brown-rock",
  N: "volcanic-rock",
  S: "packed-snow",
  Q: "mud",
};
const TURNED_BY_CHANCE = new Set(["Arbres", "Plantes", "Roches"]);

const KIT = new Map(
  [TREES, PLANTS, ROCKS, PLACES, PIERS, BUILDINGS, FURNITURE, GYMS, ARENA]
    .flat()
    .map((prop): [string, Prop] => [prop.id, prop]),
);

/** An object of the common kit (`scripts/voxel-props`), by its id. */
export function kit(id: string): Prop {
  const prop = KIT.get(id);
  if (prop === undefined) {
    throw new Error(`Objet inconnu du kit : ${id}`);
  }
  return prop;
}

/** The upper half, then the same turned by half a turn: both teams get the same ground. */
export const halfTurn = (half: readonly string[]): string[] => [
  ...half,
  ...[...half].reverse().map((line) => [...line].reverse().join("")),
];

/** The left half of each line, then its reflection. */
export const mirrored = (halves: readonly string[]): string[] =>
  halves.map((line) => line + [...line].reverse().join(""));

export type Cells = readonly { readonly x: number; readonly y: number }[];

export const rectangle = (x: number, y: number, width: number, height: number): Cells =>
  Array.from({ length: width * height }, (_, index) => ({
    x: x + (index % width),
    y: y + Math.floor(index / width),
  }));

/** The same cells on the other side of a map of this size, turned by half a turn. */
export const across = (cells: Cells, width: number, height: number): Cells =>
  cells.map(({ x, y }) => ({ x: width - 1 - x, y: height - 1 - y }));

/** True on cells chosen by chance, never two within `spacing` of each other: where trees grow. */
export function isScattered(x: number, y: number, spacing: number, seed: number): boolean {
  const own = grain(x, y, seed);
  for (let dx = -spacing; dx <= spacing; dx++) {
    for (let dy = -spacing; dy <= spacing; dy++) {
      if ((dx !== 0 || dy !== 0) && grain(x + dx, y + dy, seed) >= own) {
        return false;
      }
    }
  }
  return true;
}

function pileOf(block: string, halves: number): string[] {
  const full = Array.from({ length: Math.floor(halves / 2) }, () => block);
  const pile = halves % 2 === 0 ? full : [...full, `${block}-half`];
  const unknown = pile.find((id) => findBlock(id) === undefined);
  if (unknown !== undefined) {
    throw new Error(`Bloc inconnu : ${unknown}`);
  }
  return pile;
}

function sheetOf({ prop, isTallGrass }: PlacedObject): MapProp {
  const { name, footprint, height, wind, stand } = prop;
  const isOpen = isTallGrass === true || stand === "inside" || stand === "on";
  return {
    name: { fr: name, en: name, es: name },
    footprintWidth: footprint[0],
    footprintHeight: footprint[1],
    heightUnits: isOpen ? 0 : height,
    ...(wind === undefined ? {} : { wind }),
    ...(isTallGrass === undefined ? {} : { isTallGrass }),
  };
}

export interface BuiltMap {
  readonly map: CustomMap;
  /** What draws each of its objects. */
  readonly props: ReadonlyMap<PropKind, Prop>;
}

/** The map as the game reads it. Throws, in French, on a drawing that does not hold together. */
export function buildMap({ id, name, draw }: MapSheet): BuiltMap {
  const drawing = draw();
  const { heights, grounds, objects, legend, spawns, margin = 0, around, scenery = [] } = drawing;
  const height = grounds.length;
  const width = grounds[0]?.length ?? 0;
  for (const [what, lines] of Object.entries({ heights, grounds, objects })) {
    const wrong = lines.findIndex((line) => line.length !== width);
    if (lines.length !== height || wrong !== -1) {
      const where =
        wrong === -1 ? `${lines.length} lignes` : `ligne ${wrong} : ${lines[wrong]?.length}`;
      throw new Error(`${what} n'a pas ${width} × ${height} cases (${where})`);
    }
  }

  const props = new Map<PropKind, Prop>();
  const sheets: Record<PropKind, MapProp> = {};
  const kindOf = (object: PlacedObject): PropKind => {
    const { prop } = object;
    if (KIT.get(prop.id) !== prop && !prop.id.startsWith(`${id}-`)) {
      throw new Error(`L'objet propre à la carte doit s'appeler ${id}-… : ${prop.id}`);
    }
    // One model, two uses: the same plant can be tall grass here and scenery there.
    const kind = propKindOf(prop.id);
    const sheet = sheetOf(object);
    const known = sheets[kind];
    if (known !== undefined && known.isTallGrass !== sheet.isTallGrass) {
      throw new Error(`${prop.id} est tantôt herbe haute, tantôt non`);
    }
    sheets[kind] = sheet;
    props.set(kind, prop);
    return kind;
  };
  const placed = (object: PlacedObject, x: number, y: number): MapDecoration => {
    const { prop, turns } = object;
    const isFree = TURNED_BY_CHANCE.has(prop.family) && prop.footprint[0] === prop.footprint[1];
    const turned = turns ?? (isFree ? Math.floor(grain(x, y, 7) * 4) : 0);
    return { kind: kindOf(object), x, y, ...(turned === 0 ? {} : { turns: turned }) };
  };

  const isPlayable = (x: number, y: number): boolean => (grounds[y]?.[x] ?? " ") !== " ";
  const columns: string[][] = [];
  const decorations: MapDecoration[] = [];
  const playable: { x: number; y: number }[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isPlayable(x, y)) {
        columns.push([]);
        continue;
      }
      const letter = grounds[y]?.[x] ?? "";
      const block = GROUNDS[letter];
      if (block === undefined) {
        throw new Error(`Sol inconnu « ${letter} » en ${x}, ${y}`);
      }
      playable.push({ x, y });
      columns.push(pileOf(block, Number.parseInt(heights[y]?.[x] ?? "", 36)));
      const object = legend[objects[y]?.[x] ?? ""];
      if (object !== undefined) {
        decorations.push(placed(object, x, y));
      }
    }
  }

  const surroundings: MapSurroundings = {
    margin,
    columns: [],
    scenery: scenery.map(({ x, y, ...object }) => placed(object, x, y)),
    walls: {},
  };
  const picture: string[][] = [];
  const grown: MapDecoration[] = [];
  for (let y = -margin; y < height + margin; y++) {
    for (let x = -margin; x < width + margin; x++) {
      const distance = Math.min(...playable.map((cell) => Math.hypot(cell.x - x, cell.y - y)));
      const cell = isPlayable(x, y) ? null : (around?.(x, y, distance) ?? null);
      picture.push(cell === null ? [] : pileOf(cell.block, cell.halves));
      if (cell?.object !== undefined) {
        grown.push(placed(cell.object, x, y));
      }
    }
  }
  const walls: Partial<Record<MapEdge, MapSurroundings["walls"][MapEdge]>> = {};
  for (const [edge, wall] of Object.entries(drawing.walls ?? {})) {
    walls[edge as MapEdge] = { kind: kindOf(wall), keep: wall.keep, offset: wall.offset };
  }
  const hasSurroundings = margin > 0 || scenery.length > 0 || Object.keys(walls).length > 0;

  const map: CustomMap = {
    id,
    name,
    width,
    height,
    columns,
    decorations,
    spawns,
    hasVariedGround: true,
    ...(playable.length < width * height ? { hasFreeOutline: true } : {}),
    ...(props.size > 0 ? { props: sheets } : {}),
    ...(hasSurroundings
      ? {
          surroundings: {
            ...surroundings,
            columns: picture,
            scenery: [...surroundings.scenery, ...grown],
            walls,
          },
        }
      : {}),
  };
  return { map, props };
}
