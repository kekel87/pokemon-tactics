import { Category } from "../enums/category";
import { StatName } from "../enums/stat-name";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveCombatStats } from "./effective-combat-stats";
import { getEffectiveStat } from "./stat-modifier";

/**
 * Photo-Geyser (photon-geyser): physical when the user's Attack beats its Sp. Atk, stages included,
 * talent and item left out.
 */
export function withStrongerCategory(
  pokemon: PokemonInstance,
  move: MoveDefinition,
): MoveDefinition {
  if (move.physicalIfStronger !== true) {
    return move;
  }
  const stats = effectiveCombatStats(pokemon);
  const attack = getEffectiveStat(stats.attack, pokemon.statStages[StatName.Attack]);
  const spAttack = getEffectiveStat(stats.spAttack, pokemon.statStages[StatName.SpAttack]);
  return attack > spAttack ? { ...move, category: Category.Physical } : move;
}
