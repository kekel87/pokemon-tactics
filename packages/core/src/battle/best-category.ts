import { Category } from "../enums/category";
import { FieldGlobalKind } from "../enums/field-global-kind";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveCombatStats } from "./effective-combat-stats";
import { isInFieldGlobalZone } from "./field-global-system";
import { getEffectiveStat } from "./stat-modifier";

/**
 * Kokiyarme (shell-side-arm): physical, and then a contact move, when the target's Defense gives way
 * more easily than its Sp. Def, stat stages included. Special on a tie, where the games toss a coin.
 */
export function withBestCategory(
  move: MoveDefinition,
  attacker: PokemonInstance,
  target: PokemonInstance,
  state: BattleState,
): MoveDefinition {
  if (move.picksBestCategory !== true) {
    return move;
  }
  const own = effectiveCombatStats(attacker);
  const foe = effectiveCombatStats(target);
  const swapped = isInFieldGlobalZone(state, target.position, FieldGlobalKind.WonderRoom);
  const [defense, spDefense] = swapped
    ? [foe.spDefense, foe.defense]
    : [foe.defense, foe.spDefense];
  const physical =
    getEffectiveStat(own.attack, attacker.statStages.attack) /
    getEffectiveStat(defense, target.statStages.defense);
  const special =
    getEffectiveStat(own.spAttack, attacker.statStages.spAttack) /
    getEffectiveStat(spDefense, target.statStages.spDefense);
  return physical > special
    ? { ...move, category: Category.Physical, flags: { ...move.flags, contact: true } }
    : move;
}
