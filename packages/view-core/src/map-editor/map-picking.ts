import {
  type CustomMap,
  columnAt,
  decorationCells,
  decorationSheet,
  getBlock,
  isInside,
  type MapDecoration,
  pileHeight,
} from "@pokemon-tactic/data";
import { LIQUID_SURFACE_RATIO } from "../constants";

/** A line of sight in the space of the grid: cell (x, y) covers [x, x+1] × [y, y+1], up is in cubes. */
export interface GridRay {
  readonly origin: { readonly x: number; readonly y: number; readonly up: number };
  readonly direction: { readonly x: number; readonly y: number; readonly up: number };
}

/** What the pointer is on: a cube of a pile, a decoration, or the bottom of a hole. */
export interface MapPick {
  readonly x: number;
  readonly y: number;
  /** Rank of the cube in its pile, −1 at the bottom of a hole. */
  readonly index: number;
  /** The side touched as a step toward the next cell; null for the top. */
  readonly side: { readonly dx: number; readonly dy: number } | null;
  readonly decoration: MapDecoration | null;
}

interface Hit {
  readonly distance: number;
  readonly up: number;
  readonly side: MapPick["side"];
}

/** Where a ray enters an upright box standing on a cell. */
function enterBox(
  ray: GridRay,
  x: number,
  y: number,
  bottom: number,
  top: number,
): Hit | undefined {
  const { origin, direction } = ray;
  let near = Number.NEGATIVE_INFINITY;
  let far = Number.POSITIVE_INFINITY;
  let side: MapPick["side"] = null;
  const axes = [
    { from: origin.x, along: direction.x, min: x, max: x + 1, step: { dx: 1, dy: 0 } },
    { from: origin.y, along: direction.y, min: y, max: y + 1, step: { dx: 0, dy: 1 } },
    { from: origin.up, along: direction.up, min: bottom, max: top, step: null },
  ];
  for (const { from, along, min, max, step } of axes) {
    if (along === 0) {
      if (from < min || from > max) {
        return undefined;
      }
      continue;
    }
    const first = (along > 0 ? min - from : max - from) / along;
    const last = (along > 0 ? max - from : min - from) / along;
    if (first > near) {
      near = first;
      const sign = along > 0 ? -1 : 1;
      side = step === null ? null : { dx: step.dx * sign || 0, dy: step.dy * sign || 0 };
    }
    far = Math.min(far, last);
  }
  return near <= far ? { distance: near, up: origin.up + direction.up * near, side } : undefined;
}

/** Height a pile is seen at: a liquid stops a little below the top of its cube. */
function seenHeight(column: readonly string[]): number {
  const top = column.at(-1);
  const height = pileHeight(column);
  return top !== undefined && getBlock(top).isLiquid ? height - 1 + LIQUID_SURFACE_RATIO : height;
}

function rankAt(column: readonly string[], up: number): number {
  let top = 0;
  const rank = column.findIndex((id) => {
    top += getBlock(id).height;
    return up < top;
  });
  return rank === -1 ? column.length - 1 : rank;
}

/**
 * What the pointer is on. Computed from the map and not from the meshes: a drag keeps aiming at the
 * map as it was when it began, otherwise a cube just laid would catch the next one, and so on up.
 */
export function pickOnMap(
  map: CustomMap,
  ray: GridRay,
  options: { readonly withDecorations: boolean },
): MapPick | null {
  const nearest: { distance: number; pick: MapPick | null } = {
    distance: Number.POSITIVE_INFINITY,
    pick: null,
  };
  const keep = (hit: Hit | undefined, pick: () => MapPick): void => {
    if (hit !== undefined && hit.distance < nearest.distance) {
      nearest.distance = hit.distance;
      nearest.pick = pick();
    }
  };
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const column = columnAt(map, x, y);
      const hit = enterBox(ray, x, y, 0, seenHeight(column));
      keep(hit, () => ({
        x,
        y,
        index: hit === undefined || hit.side === null ? column.length - 1 : rankAt(column, hit.up),
        side: hit?.side ?? null,
        decoration: null,
      }));
    }
  }
  if (options.withDecorations) {
    for (const decoration of map.decorations) {
      const foot = pileHeight(columnAt(map, decoration.x, decoration.y));
      const top = foot + decorationSheet(map, decoration.kind).heightUnits;
      for (const { x, y } of decorationCells(map, decoration)) {
        if (isInside(map, x, y)) {
          keep(enterBox(ray, x, y, foot, top), () => ({
            x,
            y,
            index: columnAt(map, x, y).length - 1,
            side: null,
            decoration,
          }));
        }
      }
    }
  }
  return nearest.pick;
}
