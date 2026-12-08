import { BattleEventType } from "../../../enums/battle-event-type";
import type { BattleEvent } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveCombatStats } from "../../effective-combat-stats";
import { statManipBlockedBySubstitute } from "../../substitute-system";

/**
 * Partage Force (power-split): average the caster's and target's effective Attack and Sp. Atk, then
 * pin both mons' raw offensive stats to that average via the by-instance override
 * (`attackStatOverride` / `spAttackStatOverride`). Mirrors Partage Garde. Blocked by the target's
 * Substitute.
 */
export function handlePowerSplit(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target || statManipBlockedBySubstitute(caster, target)) {
    return [];
  }

  const casterStats = effectiveCombatStats(caster);
  const targetStats = effectiveCombatStats(target);
  const attack = Math.floor((casterStats.attack + targetStats.attack) / 2);
  const spAttack = Math.floor((casterStats.spAttack + targetStats.spAttack) / 2);

  caster.attackStatOverride = attack;
  caster.spAttackStatOverride = spAttack;
  target.attackStatOverride = attack;
  target.spAttackStatOverride = spAttack;

  return [
    {
      type: BattleEventType.PowerSplit,
      casterId: caster.id,
      targetId: target.id,
      attack,
      spAttack,
    },
  ];
}
