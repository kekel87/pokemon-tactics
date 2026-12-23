import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Plaquage, Écrasement, Flying Press… never miss someone who used Lilliput, and hit twice as hard. */
export function crushesMinimized(move: MoveDefinition, target: PokemonInstance): boolean {
  return move.flags?.minimize === true && target.usedMinimize === true;
}
