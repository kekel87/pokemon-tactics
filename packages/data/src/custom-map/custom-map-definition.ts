import {
  type MapDefinition,
  type MapFormat,
  TerrainType,
  type TileState,
} from "@pokemon-tactic/core";
import { applyDecorationsToMap } from "../tiled/parse-decorations-layer";
import { MAX_POKEMON_PER_BATTLE } from "../tiled/parse-spawns-layer";
import { getBlock } from "./block-catalog";
import {
  type CustomMap,
  columnAt,
  pileHeight,
  SPAWN_TEAM_COUNTS,
  type SpawnTeamCount,
} from "./custom-map";
import { decorationObjectOf } from "./decoration-catalog";

/** How many Pokemon each team fields, hence how many starting cells it needs. */
export function pokemonPerTeam(teamCount: SpawnTeamCount): number {
  return Math.floor(MAX_POKEMON_PER_BATTLE / teamCount);
}

function tileOf(map: CustomMap, x: number, y: number): TileState {
  const column = columnAt(map, x, y);
  const top = column.at(-1);
  return {
    position: { x, y },
    height: pileHeight(column),
    // An empty cell is what Tiled maps make of it: nothing to stand on.
    terrain: top === undefined ? TerrainType.Obstacle : getBlock(top).terrain,
    occupantId: null,
  };
}

function formatsOf(map: CustomMap): MapFormat[] {
  return SPAWN_TEAM_COUNTS.flatMap((teamCount) => {
    const zones = map.spawns[teamCount];
    if (zones === undefined) {
      return [];
    }
    const largest = Math.max(...zones.map((cells) => cells.length));
    return [
      {
        teamCount,
        maxPokemonPerTeam: Math.min(largest, pokemonPerTeam(teamCount)),
        spawnZones: zones.map((cells) => ({ positions: cells.map(({ x, y }) => ({ x, y })) })),
      },
    ];
  });
}

/** The map as the battle engine plays it, decorations turned into obstacles. */
export function mapDefinitionOf(map: CustomMap): MapDefinition {
  const definition: MapDefinition = {
    id: map.id,
    name: map.name,
    width: map.width,
    height: map.height,
    tiles: Array.from({ length: map.height }, (_, y) =>
      Array.from({ length: map.width }, (_, x) => tileOf(map, x, y)),
    ),
    formats: formatsOf(map),
  };
  // Its complaints are the checker's job (`checkCustomMap`), which names the cells.
  applyDecorationsToMap(
    definition,
    map.decorations.map((decoration) => decorationObjectOf(map, decoration)),
  );
  return definition;
}
