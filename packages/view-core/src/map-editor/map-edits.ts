import {
  type CustomMap,
  columnAt,
  decorationCells,
  getBlock,
  isInside,
  MAP_MAX_HEIGHT,
  type MapDecoration,
  type PlaceableDecorationKind,
  pileHeight,
  type SpawnTeamCount,
} from "@pokemon-tactic/data";
import type { MapPick } from "./map-picking";

export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** Each edit returns the new map, or null when it cannot be done (outside, too high…). */
type Edit = CustomMap | null;

function withColumn(map: CustomMap, { x, y }: Cell, column: readonly string[]): Edit {
  if (!isInside(map, x, y) || pileHeight(column) > MAP_MAX_HEIGHT) {
    return null;
  }
  const columns = [...map.columns];
  columns[y * map.width + x] = column;
  return { ...map, columns };
}

/** The cell a block laid on `pick` goes to: the same one from above, the next one from a side. */
export function placementCell(map: CustomMap, pick: MapPick): Cell | null {
  const cell = { x: pick.x + (pick.side?.dx ?? 0), y: pick.y + (pick.side?.dy ?? 0) };
  return isInside(map, cell.x, cell.y) ? cell : null;
}

/** The pile a block would stand on: a liquid gives way, since nothing floats on it. */
export function pileUnder(map: CustomMap, { x, y }: Cell): readonly string[] {
  const column = columnAt(map, x, y);
  const top = column.at(-1);
  return top !== undefined && getBlock(top).isLiquid ? column.slice(0, -1) : column;
}

export function placeBlock(map: CustomMap, cell: Cell, blockId: string): Edit {
  return withColumn(map, cell, [...pileUnder(map, cell), blockId]);
}

export function replaceBlock(map: CustomMap, pick: MapPick, blockId: string): Edit {
  const column = [...columnAt(map, pick.x, pick.y)];
  const isTop = pick.index === column.length - 1;
  if (pick.index >= 0 && column[pick.index] === blockId) {
    return null;
  }
  if (getBlock(blockId).isLiquid && !isTop) {
    return null;
  }
  column[Math.max(0, pick.index)] = blockId;
  return withColumn(map, pick, column);
}

/** Takes one cube out; what stood on it comes down. */
export function removeBlock(map: CustomMap, pick: MapPick): Edit {
  const column = columnAt(map, pick.x, pick.y);
  return column[pick.index] === undefined
    ? null
    : withColumn(
        map,
        pick,
        column.filter((_, index) => index !== pick.index),
      );
}

export function removeDecoration(map: CustomMap, decoration: MapDecoration): Edit {
  if (!map.decorations.includes(decoration)) {
    return null;
  }
  return { ...map, decorations: map.decorations.filter((other) => other !== decoration) };
}

/** Puts a decoration down, taking the place of any it would overlap. */
export function placeDecoration(map: CustomMap, cell: Cell, kind: PlaceableDecorationKind): Edit {
  const decoration: MapDecoration = { kind, x: cell.x, y: cell.y };
  const footprint = decorationCells(map, decoration);
  if (footprint.some(({ x, y }) => !isInside(map, x, y))) {
    return null;
  }
  const isFree = (other: MapDecoration): boolean =>
    !decorationCells(map, other).some((taken) =>
      footprint.some(({ x, y }) => x === taken.x && y === taken.y),
    );
  return { ...map, decorations: [...map.decorations.filter(isFree), decoration] };
}

/** Gives a cell to a team in one format (`team` null: to nobody). */
export function paintSpawn(
  map: CustomMap,
  { x, y }: Cell,
  teamCount: SpawnTeamCount,
  team: number | null,
): Edit {
  if (!isInside(map, x, y)) {
    return null;
  }
  const current = map.spawns[teamCount] ?? Array.from({ length: teamCount }, () => []);
  const isHere = (cell: Cell): boolean => cell.x === x && cell.y === y;
  const owner = current.findIndex((cells) => cells.some(isHere));
  if (owner === (team ?? -1)) {
    return null;
  }
  const zones = current.map((cells, index) => {
    const others = cells.filter((cell) => !isHere(cell));
    return index === team ? [...others, { x, y }] : others;
  });
  const { [teamCount]: _, ...otherFormats } = map.spawns;
  // A format without a single cell is a format the map does not offer.
  const isEmpty = zones.every((cells) => cells.length === 0);
  return { ...map, spawns: isEmpty ? otherFormats : { ...map.spawns, [teamCount]: zones } };
}

/** Lets the grounds of the map vary from cell to cell, or not. */
export function varyGround(map: CustomMap, isVaried: boolean): CustomMap {
  const { hasVariedGround: _, ...plain } = map;
  return isVaried ? { ...plain, hasVariedGround: true } : plain;
}
