import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { storeDamage } from "../stored-damage";
import { strikeSubstituteInstead } from "../strike-substitute";

/**
 * Croc Fatal (super-fang): deals fixed damage equal to half the target's current HP (min 1). Pure HP
 * write — no crit, no STAB, no type chart (mirrors Effort / endeavor), so it touches Ghosts and
 * ignores the target's defenses. The `max(1, …)` means it CAN KO a target already at 1-2 HP. Like the
 * other non-damage HP-write effects in this engine (Effort, Balance), it is NOT gated by Protection —
 * `checkDefense` only runs on the `Damage` effect path, which this move does not use.
 */
export function handleSuperFang(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target || target.currentHp <= 0) {
    return [];
  }
  const damage = trainerDamage(target, Math.max(1, Math.floor(target.currentHp / 2)));
  const cloneEvents = strikeSubstituteInstead(context, target, damage);
  if (cloneEvents !== null) {
    return cloneEvents;
  }
  markStruck(context.shared, target);
  const shellEvents = strikeShell(context.abilityRegistry, target, caster, context.move);
  if (shellEvents !== null) {
    return shellEvents;
  }
  target.currentHp = Math.max(0, target.currentHp - damage);
  storeDamage(target, caster.id, damage);
  return [
    {
      type: BattleEventType.SuperFangApplied,
      attackerId: caster.id,
      targetId: target.id,
      damage,
    },
  ];
}
