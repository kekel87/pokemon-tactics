import type { HeldItemTypeSource } from "../enums/held-item-type-source";
import type { PokemonType } from "../enums/pokemon-type";

/** What a held item gives to the moves that read their type on it. */
export interface GrantedMoveType {
  source: HeldItemTypeSource;
  type: PokemonType;
  power?: number;
}
