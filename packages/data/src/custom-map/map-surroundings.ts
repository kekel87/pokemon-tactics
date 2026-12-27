import type { CustomMap, MapDecoration } from "./custom-map";
import type { PropKind } from "./map-prop";

/** The sides of the grid, by the line of cells they run along. */
export const MAP_EDGES = ["x-min", "y-min", "x-max", "y-max"] as const;
export type MapEdge = (typeof MAP_EDGES)[number];

/** Cells of scenery on each side of a map, at most. */
export const SURROUNDINGS_MAX_MARGIN = 12;

/** A wall or a row of fronts along a side. Goes down when it stands between the camera and the map. */
export interface MapWall {
  readonly kind: PropKind;
  /** Voxels left above the ground once down. */
  readonly keep: number;
  /** Cells from the edge of the map, outwards. */
  readonly offset: number;
}

export interface MapSurroundings {
  /** Cells added on each side. */
  readonly margin: number;
  /**
   * Piles of the whole picture, margin included, row by row. Those of the playable cells are empty:
   * the map itself holds them.
   */
  readonly columns: readonly (readonly string[])[];
  /** In the cells of the map: negative before the first one. Halves are allowed. */
  readonly scenery: readonly MapDecoration[];
  readonly walls: Readonly<Partial<Record<MapEdge, MapWall>>>;
}

/** The pile of a cell of the picture, playable or not. */
export function pictureColumnAt(map: CustomMap, x: number, y: number): readonly string[] {
  const isInMap = x >= 0 && y >= 0 && x < map.width && y < map.height;
  const own = isInMap ? map.columns[y * map.width + x] : undefined;
  if (own !== undefined && own.length > 0) {
    return own;
  }
  const { surroundings } = map;
  if (surroundings === undefined) {
    return [];
  }
  const { margin, columns } = surroundings;
  const width = map.width + 2 * margin;
  const [column, row] = [x + margin, y + margin];
  return column >= 0 && column < width ? (columns[row * width + column] ?? []) : [];
}
