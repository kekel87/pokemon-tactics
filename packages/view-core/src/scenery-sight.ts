import { CAMERA_AZIMUTH, DIMETRIC_ELEVATION, TILE_HEIGHT_SCALE } from "./constants";
import type { LoadedTiledMap } from "./tiled-map";

/** Cubes a line of sight comes down over one cell. */
const DROP_PER_CELL = Math.tan(DIMETRIC_ELEVATION) / TILE_HEIGHT_SCALE;
const STEP = 0.5;
/** An object may cover this much of the map, in cells along the line of sight, and stay up. */
const TOLERATED_CELLS = STEP;

/** Height of the ground as drawn, scenery included. */
export function groundHeightAt(
  { map, margin, piles }: Pick<LoadedTiledMap, "map" | "margin" | "piles">,
  x: number,
  y: number,
): number {
  const width = map.width + 2 * margin;
  const pile = piles[(y + margin) * width + x + margin] ?? [];
  return pile.reduce((height, block) => height + block.height, 0);
}

/** Is this a cell of the map one plays on, and not the scenery around it? */
export function isPlayable(
  { visualTiles }: Pick<LoadedTiledMap, "visualTiles">,
  x: number,
  y: number,
): boolean {
  const tile = visualTiles[y]?.[x];
  return tile !== undefined && tile.isOutside !== true;
}

export interface SceneryBody {
  /** Its middle, in cells. */
  readonly x: number;
  readonly y: number;
  /** In cubes, from the foot of the map. */
  readonly top: number;
  readonly radius: number;
}

/**
 * Would an object of the scenery hide playable cells, seen from the camera turned by `quarter`? Its
 * shadow, cast away from the camera along the line of sight, is followed cell by cell.
 */
export function hidesMapFrom(
  loaded: Pick<LoadedTiledMap, "visualTiles">,
  { x, y, top, radius }: SceneryBody,
  quarter: number,
): boolean {
  const azimuth = CAMERA_AZIMUTH + (quarter * Math.PI) / 2;
  // The grid runs along Z for x and along X for y.
  const away = { x: -Math.sin(azimuth), y: -Math.cos(azimuth) };
  return [-radius, 0, radius].some((aside) => {
    let covered = 0;
    for (let distance = 0; distance * DROP_PER_CELL < top; distance += STEP) {
      const column = Math.round(x + away.x * distance - away.y * aside);
      const row = Math.round(y + away.y * distance + away.x * aside);
      const height = loaded.visualTiles[row]?.[column]?.height ?? 0;
      if (isPlayable(loaded, column, row) && top - distance * DROP_PER_CELL > height) {
        covered += STEP;
      }
    }
    return covered > TOLERATED_CELLS;
  });
}
