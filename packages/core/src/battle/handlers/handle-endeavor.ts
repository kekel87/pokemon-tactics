import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { answerSetLoss, interruptCharge } from "../answer-hit";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { faintEvents, recordSetLoss } from "../record-set-loss";
import { strikeSubstituteInstead } from "../strike-substitute";

/**
 * Effort (endeavor): sets the target's current HP to the caster's current HP, but only when the
 * target has MORE HP than the caster. Otherwise the move fails. Pure HP copy — never KOs the target
 * (it keeps at least the caster's HP, which is ≥ 1 while the caster is alive), Aventure trainers aside. Single-target contact;
 * blocked upstream by Protection.
 */
export function handleEndeavor(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target) {
    return [];
  }
  // Les PV d'un dresseur comptent ses coups, pas des PV : Effort lui retire un coup comme une attaque.
  if (target.isTrainer !== true && target.currentHp <= caster.currentHp) {
    return [{ type: BattleEventType.EndeavorFailed, attackerId: caster.id }];
  }
  const damage = trainerDamage(target, Math.max(1, target.currentHp - caster.currentHp));
  const cloneEvents = strikeSubstituteInstead(context, target, damage);
  if (cloneEvents !== null) {
    return cloneEvents;
  }
  const hpBefore = target.currentHp;
  const wasAtMaxHp = hpBefore === target.maxHp;
  markStruck(context.shared, target);
  const shellEvents = strikeShell(context.abilityRegistry, target, caster, context.move);
  if (shellEvents !== null) {
    const lost = hpBefore - target.currentHp;
    return [
      ...shellEvents,
      ...answerSetLoss(context, target, { damage: lost, hpLost: lost, wasAtMaxHp }),
    ];
  }
  target.currentHp -= damage;
  recordSetLoss(context, target, damage);
  return [
    ...interruptCharge(context, target),
    {
      type: BattleEventType.EndeavorApplied,
      attackerId: caster.id,
      targetId: target.id,
      damage,
    },
    ...faintEvents(target),
    ...answerSetLoss(context, target, { damage, hpLost: damage, wasAtMaxHp }),
  ];
}
