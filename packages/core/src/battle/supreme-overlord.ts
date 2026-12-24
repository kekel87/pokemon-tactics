import { Category } from "../enums/category";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { isFallen } from "./fighters";

const BOOST_PER_FALLEN_ALLY = 0.1;
const MAX_FALLEN_ALLIES = 5;

/**
 * Général Suprême (supreme-overlord): the holder's moves gain 10% per K.O. teammate, five at most.
 * Counted at each hit (canon: on entering), applied after the roll.
 */
export function supremeOverlordMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
): number {
  if (move.category === Category.Status || effectiveAbilityId(attacker) !== "supreme-overlord") {
    return 1;
  }
  let fallen = 0;
  for (const pokemon of state.pokemon.values()) {
    if (
      pokemon.id !== attacker.id &&
      pokemon.playerId === attacker.playerId &&
      isFallen(state, pokemon)
    ) {
      fallen += 1;
    }
  }
  return 1 + BOOST_PER_FALLEN_ALLY * Math.min(fallen, MAX_FALLEN_ALLIES);
}
