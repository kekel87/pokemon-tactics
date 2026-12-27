import type { Position } from "@pokemon-tactic/core";
import { REQUIRED_TEAM_COUNTS } from "../tiled/validate-tiled-map";
import { getBlock } from "./block-catalog";
import type { PlaceableDecorationKind } from "./decoration-catalog";
import type { MapProp, PropKind } from "./map-prop";
import type { MapSurroundings } from "./map-surroundings";

/** Team counts a map can declare starting zones for. */
export const SPAWN_TEAM_COUNTS = REQUIRED_TEAM_COUNTS;
export type SpawnTeamCount = (typeof SPAWN_TEAM_COUNTS)[number];

export function isSpawnTeamCount(value: number): value is SpawnTeamCount {
  return (SPAWN_TEAM_COUNTS as readonly number[]).includes(value);
}

export const MAP_MIN_SIZE = 4;
export const MAP_MAX_SIZE = 32;
/** In cubes. The highest map of the game reaches 4.5. */
export const MAP_MAX_HEIGHT = 8;

export interface MapDecoration {
  readonly kind: PlaceableDecorationKind | PropKind;
  readonly x: number;
  readonly y: number;
  /** Quarter turns. An odd one swaps the sides of what it covers, still from its lower left cell. */
  readonly turns?: number;
}

/** Starting cells of each team, in team order. */
export type SpawnZones = readonly (readonly Position[])[];

/**
 * A map made in the game's editor: piles of blocks, decorations, starting zones. Immutable: an edit
 * returns a new map, which is what makes undo a list of maps.
 */
export interface CustomMap {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  /** One pile of block ids per cell, bottom to top, row by row (`y * width + x`). */
  readonly columns: readonly (readonly string[])[];
  readonly decorations: readonly MapDecoration[];
  readonly spawns: Readonly<Partial<Record<SpawnTeamCount, SpawnZones>>>;
  /** Whether some cells wear a spare picture of their ground. Left out of a map that does not. */
  readonly hasVariedGround?: true;
  /** Whether its outline is free: the empty cells that reach an edge are out of the map. */
  readonly hasFreeOutline?: true;
  /** The objects drawn for this map, by the kind its decorations name them with. */
  readonly props?: Readonly<Record<PropKind, MapProp>>;
  /** What is seen around the playable cells, which the rules know nothing of. */
  readonly surroundings?: MapSurroundings;
}

export function columnAt(map: CustomMap, x: number, y: number): readonly string[] {
  return isInside(map, x, y) ? (map.columns[y * map.width + x] ?? []) : [];
}

/** Height of a pile, in cubes. */
export function pileHeight(column: readonly string[]): number {
  return column.reduce((total, id) => total + getBlock(id).height, 0);
}

export function isInside(map: Pick<CustomMap, "width" | "height">, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < map.width && y < map.height;
}

/** A flat map ready to play on: nothing to dig out before the first gesture. */
export function createFlatMap(options: {
  id: string;
  name: string;
  width: number;
  height: number;
  blockId: string;
}): CustomMap {
  const { id, name, width, height, blockId } = options;
  return {
    id,
    name,
    width,
    height,
    columns: Array.from({ length: width * height }, () => [blockId]),
    decorations: [],
    spawns: {},
  };
}
