import type { PokemonInstance } from "./pokemon-instance";

/** Whom a move brings back or heals, and the HP it leaves them with. */
export interface RaisedMon {
  readonly pokemon: PokemonInstance;
  readonly hp: number;
  /** False for a mon that was still standing: it is only healed. */
  readonly isRevived: boolean;
}
