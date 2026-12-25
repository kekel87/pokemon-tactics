import type { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { TileState } from "../types/tile-state";
import { isAirborneAt, terrainTypesAt } from "./effective-flying";
import { canStopOn } from "./height-traversal";
import { getImmuneTerrains } from "./terrain-effects";

/** The mon could end its move on that tile, whoever stands there now. */
export function canStandAt(
  state: BattleState,
  pokemon: PokemonInstance,
  types: PokemonType[],
  tile: TileState,
): boolean {
  const isFlying = isAirborneAt(state, pokemon, types, tile.position);
  const terrainTypes = terrainTypesAt(state, pokemon, types, tile.position);
  return canStopOn(tile.terrain, isFlying, getImmuneTerrains(terrainTypes, isFlying));
}
