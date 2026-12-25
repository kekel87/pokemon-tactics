import type { PokemonType } from "../enums/pokemon-type";
import { TerrainType } from "../enums/terrain-type";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { TileState } from "../types/tile-state";
import { isAirborneAt } from "./effective-flying";

/**
 * The mon wouldn't be stuck on that tile, whoever is there now: only a flyer comes down from a tree or a wall. Lava and
 * deep water hold it, with their own consequences (`decision-642`).
 */
export function canStandAt(
  state: BattleState,
  pokemon: PokemonInstance,
  types: PokemonType[],
  tile: TileState,
): boolean {
  return (
    tile.terrain !== TerrainType.Obstacle || isAirborneAt(state, pokemon, types, tile.position)
  );
}
