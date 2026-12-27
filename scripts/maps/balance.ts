import {
  canTraverse,
  isTerrainPassable,
  type MapDefinition,
  type Position,
} from "../../packages/core/src/index.js";

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const keyOf = ({ x, y }: Position): string => `${x},${y}`;

/** Steps on foot from the nearest of `starts` to every cell that can be reached. */
function distancesFrom({ tiles }: MapDefinition, starts: readonly Position[]): Map<string, number> {
  const distances = new Map(starts.map((start) => [keyOf(start), 0]));
  const queue = [...starts];
  for (const from of queue) {
    const source = tiles[from.y]?.[from.x];
    for (const [dx, dy] of STEPS) {
      const to = { x: from.x + dx, y: from.y + dy };
      const target = tiles[to.y]?.[to.x];
      if (
        source !== undefined &&
        target !== undefined &&
        !distances.has(keyOf(to)) &&
        canTraverse({
          fromHeight: source.height,
          toHeight: target.height,
          fromTerrain: source.terrain,
          toTerrain: target.terrain,
          isFlying: false,
          isGhost: false,
        })
      ) {
        distances.set(keyOf(to), (distances.get(keyOf(from)) ?? 0) + 1);
        queue.push(to);
      }
    }
  }
  return distances;
}

export interface Balance {
  /** Steps on foot between the two closest starting cells of different teams. */
  readonly apart: number;
  /** Cells each team is the first to reach. */
  readonly nearer: readonly number[];
  /** Cells one can stand on, and that some team never reaches on foot. */
  readonly stranded: readonly string[];
}

/** How fair a format is, which `checkCustomMap` does not measure. */
export function balanceOf(definition: MapDefinition, teamCount: number): Balance {
  const zones =
    definition.formats
      .find((format) => format.teamCount === teamCount)
      ?.spawnZones.map(({ positions }) => positions) ?? [];
  const reach = zones.map((cells) => distancesFrom(definition, cells));
  const free = definition.tiles
    .flat()
    .filter(({ terrain }) => isTerrainPassable(terrain))
    .map(({ position }) => keyOf(position));
  const distanceOf = (team: number, key: string): number =>
    reach[team]?.get(key) ?? Number.POSITIVE_INFINITY;
  return {
    apart: Math.min(
      ...zones.flatMap((_, team) =>
        zones.flatMap((cells, other) =>
          other === team ? [] : cells.map((cell) => distanceOf(team, keyOf(cell))),
        ),
      ),
    ),
    nearer: zones.map(
      (_, team) =>
        free.filter((key) =>
          zones.every(
            (_other, other) => other === team || distanceOf(team, key) < distanceOf(other, key),
          ),
        ).length,
    ),
    stranded: free.filter((key) => zones.some((_, team) => !reach[team]?.has(key))),
  };
}
