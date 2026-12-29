import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { answerSetLoss, interruptCharge } from "../answer-hit";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { faintEvents, recordSetLoss } from "../record-set-loss";
import { strikeSubstituteInstead } from "../strike-substitute";
import { surviveLethalHit } from "../survive-lethal-hit";

/**
 * Tout ou Rien (final-gambit): deals fixed damage equal to the caster's CURRENT HP to a single
 * target, then the caster faints (self-KO handled engine-side via `selfKoOnConnect`). Weaknesses and
 * resistances change nothing; an immune target never gets here (`processEffects`).
 */
export function handleFinalGambit(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target || target.currentHp <= 0) {
    return [];
  }

  const damage = trainerDamage(target, caster.currentHp);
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

  const survival = surviveLethalHit(context, target, damage);
  const applied = survival === null ? Math.min(damage, target.currentHp) : target.currentHp - 1;
  target.currentHp -= applied;
  context.shared.lastDamageDealt += applied;
  recordSetLoss(context, target, applied);

  const events: BattleEvent[] = [
    ...interruptCharge(context, target),
    { type: BattleEventType.DamageDealt, targetId: target.id, amount: applied, effectiveness: 1 },
    {
      type: BattleEventType.FinalGambitApplied,
      attackerId: caster.id,
      targetId: target.id,
      damage: applied,
    },
  ];

  if (survival !== null) {
    events.push(...survival);
  }
  events.push(
    ...faintEvents(target),
    ...answerSetLoss(context, target, { damage: applied, hpLost: applied, wasAtMaxHp }),
  );

  return events;
}
