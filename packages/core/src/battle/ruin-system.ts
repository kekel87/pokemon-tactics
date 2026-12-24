import { Category } from "../enums/category";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { effectiveAbilityId } from "./effective-ability";
import { hitsDefense } from "./hits-defense";

const RUIN_MULTIPLIER = 0.75;
const RUIN_RADIUS = 2;

/**
 * Whether a living holder of `abilityId`, other than `pokemon`, stands within r2 of it. A holder of
 * the same Fléau is immune to it (Showdown).
 */
function ruinCovers(state: BattleState, pokemon: PokemonInstance, abilityId: string): boolean {
  if (effectiveAbilityId(pokemon) === abilityId) {
    return false;
  }
  for (const holder of state.pokemon.values()) {
    if (
      holder.id !== pokemon.id &&
      holder.currentHp > 0 &&
      effectiveAbilityId(holder) === abilityId &&
      manhattanDistance(holder.position, pokemon.position) <= RUIN_RADIUS
    ) {
      return true;
    }
  }
  return false;
}

/**
 * The four Fléau abilities lower one stat ×0.75 of every Pokémon within 2 tiles of the holder, the
 * holder excepted (canon: the whole field), allies included: Bois du Fléau (tablets-of-ruin) the
 * attacker's Attack, Urne du Fléau (vessel-of-ruin) its Sp. Atk, Épée du Fléau (sword-of-ruin) the
 * target's Defense, Perles du Fléau (beads-of-ruin) its Sp. Def. Applied after the roll.
 */
export function ruinMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
): number {
  if (move.category === Category.Status) {
    return 1;
  }
  const physical = move.category === Category.Physical;
  let multiplier = 1;
  if (ruinCovers(state, attacker, physical ? "tablets-of-ruin" : "vessel-of-ruin")) {
    multiplier *= RUIN_MULTIPLIER;
  }
  if (ruinCovers(state, defender, hitsDefense(move) ? "sword-of-ruin" : "beads-of-ruin")) {
    multiplier /= RUIN_MULTIPLIER;
  }
  return multiplier;
}
