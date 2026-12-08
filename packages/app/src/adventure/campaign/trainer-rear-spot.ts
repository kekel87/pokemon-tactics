import {
  directionFromTo,
  isTerrainPassable,
  type MapDefinition,
  type MapFormat,
  type PlacementEntry,
  type Position,
} from "@pokemon-tactic/core";

/** Le dresseur reste à portée de ses Pokémon : au plus à cette distance de sa zone de départ. */
const REAR_REACH = 2;

const keyOf = (position: Position) => `${position.x},${position.y}`;
const distance = (from: Position, to: Position) =>
  Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
const centerOf = (positions: readonly Position[]): Position => ({
  x: positions.reduce((sum, position) => sum + position.x, 0) / positions.length,
  y: positions.reduce((sum, position) => sum + position.y, 0) / positions.length,
});

/**
 * Pose chaque dresseur sur le point arrière de son camp (décision du 2026-12-08) : la case libre et
 * praticable, à `REAR_REACH` cases au plus de sa zone, la plus reculée sur l'axe qui sépare les deux
 * camps ; à égalité, la plus proche du centre de son camp. Ses Pokémon gardent leurs cases.
 */
export function placeTrainersAtRear(
  placements: readonly PlacementEntry[],
  trainerIds: readonly string[],
  format: MapFormat,
  map: MapDefinition,
  teamIndexOf: (pokemonId: string) => number,
): PlacementEntry[] {
  const occupied = new Set(
    placements
      .filter((entry) => !trainerIds.includes(entry.pokemonId))
      .map((entry) => keyOf(entry.position)),
  );
  const passable = (position: Position) => {
    const tile = map.tiles[position.y]?.[position.x];
    return tile !== undefined && isTerrainPassable(tile.terrain);
  };
  return placements.map((entry) => {
    if (!trainerIds.includes(entry.pokemonId)) {
      return entry;
    }
    const teamIndex = teamIndexOf(entry.pokemonId);
    const own = format.spawnZones[teamIndex]?.positions ?? [];
    const enemies = format.spawnZones
      .filter((_, index) => index !== teamIndex)
      .flatMap((zone) => zone.positions);
    if (own.length === 0 || enemies.length === 0) {
      return entry;
    }
    const enemyCenter = centerOf(enemies);
    const ownCenter = centerOf(own);
    const axis = { x: ownCenter.x - enemyCenter.x, y: ownCenter.y - enemyCenter.y };
    const length = Math.hypot(axis.x, axis.y) || 1;
    const depthBehind = (position: Position) =>
      ((position.x - ownCenter.x) * axis.x + (position.y - ownCenter.y) * axis.y) / length;
    let best: Position | null = null;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const position = { x, y };
        if (occupied.has(keyOf(position)) || !passable(position)) {
          continue;
        }
        if (!own.some((cell) => distance(cell, position) <= REAR_REACH)) {
          continue;
        }
        // Recul sur l'axe qui sépare les camps d'abord, puis proximité de son camp.
        const score = depthBehind(position) * 100 - distance(position, ownCenter);
        if (score > bestScore) {
          bestScore = score;
          best = position;
        }
      }
    }
    if (best === null) {
      return entry;
    }
    occupied.add(keyOf(best));
    return {
      pokemonId: entry.pokemonId,
      position: best,
      direction: directionFromTo(best, enemyCenter),
    };
  });
}
