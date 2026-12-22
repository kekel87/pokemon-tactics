import { BattleEventType } from "../../../enums/battle-event-type";
import type { BattleEvent } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveCombatStats } from "../../effective-combat-stats";

/** Astuce Force (power-trick): the raw stats trade places, stages stay put. Casting again undoes it. */
export function handleSwapOwnAttackDefense(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const { attack, defense } = effectiveCombatStats(caster);
  caster.attackStatOverride = defense;
  caster.defenseStatOverride = attack;
  return [{ type: BattleEventType.AttackDefenseSwapped, pokemonId: caster.id }];
}
