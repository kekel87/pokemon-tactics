import {
  type CustomMap,
  columnAt,
  decorationCells,
  isInside,
  MAP_MAX_SIZE,
  MAP_MIN_SIZE,
  type SpawnTeamCount,
} from "@pokemon-tactic/data";
import type { Cell } from "./map-edits";

/** The sides of the grid, as Tiled names them: north is the row `y = 0`, west the column `x = 0`. */
export const MAP_SIDES = ["north", "east", "south", "west"] as const;
export type MapSide = (typeof MAP_SIDES)[number];

/** Rows to add on each side; negative, to take away. */
export type MapSizeChange = Readonly<Record<MapSide, number>>;

export function resizedSize(
  map: CustomMap,
  change: MapSizeChange,
): { readonly width: number; readonly height: number } {
  return {
    width: map.width + change.west + change.east,
    height: map.height + change.north + change.south,
  };
}

export function isMapSizeAllowed(size: {
  readonly width: number;
  readonly height: number;
}): boolean {
  return [size.width, size.height].every((side) => side >= MAP_MIN_SIZE && side <= MAP_MAX_SIZE);
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Where a cell of the map goes, and whether it is still in the map there. */
function mover(
  map: CustomMap,
  change: MapSizeChange,
): { moved: (cell: Cell) => Cell; stays: (cell: Cell) => boolean } {
  const size = resizedSize(map, change);
  const moved = ({ x, y }: Cell): Cell => ({ x: x + change.west, y: y + change.north });
  return {
    moved,
    stays: (cell) => {
      const { x, y } = moved(cell);
      return isInside(size, x, y);
    },
  };
}

/**
 * The map with rows added or taken away on its sides, everything still standing where it stood.
 * New cells get one `fill` block or, when it is null, the pile of the nearest cell of the edge.
 * Null when nothing changes or the size is not allowed.
 */
export function resizeMap(
  map: CustomMap,
  change: MapSizeChange,
  fill: string | null,
): CustomMap | null {
  const size = resizedSize(map, change);
  if (!isMapSizeAllowed(size) || MAP_SIDES.every((side) => change[side] === 0)) {
    return null;
  }
  const { moved, stays } = mover(map, change);
  const { north, east, south, west } = change;
  const columns = Array.from({ length: size.width * size.height }, (_, index) => {
    const x = (index % size.width) - west;
    const y = Math.floor(index / size.width) - north;
    if (isInside(map, x, y)) {
      return columnAt(map, x, y);
    }
    return fill === null
      ? columnAt(
          map,
          // The edge that stays: a row taken away on one side must not come back on another.
          clamp(x, Math.max(0, -west), Math.max(0, map.width - 1 + Math.min(0, east))),
          clamp(y, Math.max(0, -north), Math.max(0, map.height - 1 + Math.min(0, south))),
        )
      : [fill];
  });
  const decorations = map.decorations
    .filter((decoration) => decorationCells(map, decoration).every(stays))
    .map((decoration) => ({ ...decoration, ...moved(decoration) }));
  const spawns: Partial<Record<SpawnTeamCount, readonly (readonly Cell[])[]>> = {};
  for (const [format, zones] of Object.entries(map.spawns)) {
    const kept = zones.map((cells) => cells.filter(stays).map(moved));
    // A format without a single cell is a format the map does not offer.
    if (kept.some((cells) => cells.length > 0)) {
      Object.assign(spawns, { [format]: kept });
    }
  }
  // Drawn around the former outline, the scenery would no longer meet the new one.
  const { surroundings: _, ...bare } = map;
  return { ...bare, ...size, columns, decorations, spawns };
}

/** What the rows taken away carry off. */
export function lostToResize(
  map: CustomMap,
  change: MapSizeChange,
): { readonly cells: number; readonly decorations: number; readonly spawns: number } {
  const { stays } = mover(map, change);
  const spawns = new Set(
    Object.values(map.spawns)
      .flat(2)
      .filter((cell) => !stays(cell))
      .map(({ x, y }) => `${x},${y}`),
  );
  return {
    cells: map.columns.filter(
      (_, index) => !stays({ x: index % map.width, y: Math.floor(index / map.width) }),
    ).length,
    decorations: map.decorations.filter(
      (decoration) => !decorationCells(map, decoration).every(stays),
    ).length,
    spawns: spawns.size,
  };
}
