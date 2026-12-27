import { type CustomMap, decorationCells, pileHeight } from "@pokemon-tactic/data";
import { type Cell, pileUnder } from "./map-edits";
import type { GridRay } from "./map-picking";

export const AREA_SHAPES = ["square", "round"] as const;
export type AreaShape = (typeof AREA_SHAPES)[number];

/** At this size every corner is within the circle: a round would be a square. */
const SMALLEST_ROUND = 3;
const SMALLEST_ROUND_REACH = 0.8;

/** The cells from one corner to the other, or the round that fits between them. Row by row. */
export function areaCells(from: Cell, to: Cell, shape: AreaShape): Cell[] {
  const left = Math.min(from.x, to.x);
  const top = Math.min(from.y, to.y);
  const width = Math.abs(to.x - from.x) + 1;
  const depth = Math.abs(to.y - from.y) + 1;
  const reach = width === SMALLEST_ROUND && depth === SMALLEST_ROUND ? SMALLEST_ROUND_REACH : 1;
  const cells: Cell[] = [];
  for (let row = 0; row < depth; row++) {
    for (let column = 0; column < width; column++) {
      const across = (2 * column + 1) / width - 1;
      const along = (2 * row + 1) / depth - 1;
      if (shape === "square" || across ** 2 + along ** 2 <= reach) {
        cells.push({ x: left + column, y: top + row });
      }
    }
  }
  return cells;
}

/** Height of what a block laid there would stand on: a pond is a step below its banks. */
export function groundLevel(map: CustomMap, cell: Cell): number {
  return pileHeight(pileUnder(map, cell));
}

/** The decoration standing on a cell, whichever of its cells that is. */
export function decorationAt(
  map: CustomMap,
  cell: Cell,
): CustomMap["decorations"][number] | undefined {
  return map.decorations.find((decoration) =>
    decorationCells(map, decoration).some(({ x, y }) => x === cell.x && y === cell.y),
  );
}

/** Where a ray crosses a level, even off the map. Null when it runs along it. */
export function cellAtLevel({ origin, direction }: GridRay, level: number): Cell | null {
  if (direction.up === 0) {
    return null;
  }
  const distance = (level - origin.up) / direction.up;
  return {
    x: Math.floor(origin.x + direction.x * distance),
    y: Math.floor(origin.y + direction.y * distance),
  };
}
