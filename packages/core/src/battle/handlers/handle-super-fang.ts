import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { answerSetLoss, interruptCharge } from "../answer-hit";
import { answerLastHit } from "../answer-last-hit";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { faintEvents, recordSetLoss } from "../record-set-loss";
import { strikeSubstituteInstead } from "../strike-substitute";
import { surviveLethalHit } from "../survive-lethal-hit";

/**
 * Croc Fatal (super-fang): deals fixed damage equal to half the target's current HP (min 1). Pure HP
 * write: no crit, no STAB, no weakness nor resistance (mirrors Effort / endeavor). The `max(1, …)`
 * means it CAN KO a target already at 1 HP. Abri and an immunity to its type stop it before it gets
 * here (`processEffects`). Amour Filial strikes again, for half of what is left.
 */
export function handleSuperFang(context: EffectContext): BattleEvent[] {
  const { hits = 1 } = context.effect as Extract<Effect, { kind: typeof EffectKind.HalveTargetHp }>;
  const [target] = context.targets;
  const events: BattleEvent[] = [];
  if (!target) {
    return events;
  }
  let hitsLanded = 0;
  let hpLost = 0;
  while (
    hitsLanded < hits &&
    target.currentHp > 0 &&
    (hitsLanded === 0 || context.attacker.currentHp > 0)
  ) {
    const hpBefore = target.currentHp;
    const { events: strikeEvents, taken } = strikeOnce(context, target);
    events.push(...strikeEvents);
    if (taken !== undefined) {
      const damage = hpBefore - target.currentHp;
      const isInSeries = hits > 1;
      const wasAtMaxHp = hpBefore === target.maxHp;
      hpLost += taken === "body" ? damage : 0;
      events.push(
        ...answerSetLoss(context, target, { damage, hpLost: damage, wasAtMaxHp, isInSeries }),
      );
    }
    hitsLanded++;
  }
  if (hits > 1 && hitsLanded > 0) {
    events.push({
      type: BattleEventType.MultiHitComplete,
      attackerId: context.attacker.id,
      targetId: target.id,
      totalHits: hitsLanded,
    });
    events.push(...answerLastHit(context, target, hpLost));
  }
  return events;
}

/** One bite: a Clone or a shell takes it whole for its holder. */
function strikeOnce(
  context: EffectContext,
  target: PokemonInstance,
): { events: BattleEvent[]; taken?: "shell" | "body" } {
  const caster = context.attacker;
  const damage = trainerDamage(target, Math.max(1, Math.floor(target.currentHp / 2)));
  const cloneEvents = strikeSubstituteInstead(context, target, damage);
  if (cloneEvents !== null) {
    return { events: cloneEvents };
  }
  markStruck(context.shared, target);
  const shellEvents = strikeShell(context.abilityRegistry, target, caster, context.move);
  if (shellEvents !== null) {
    return { events: shellEvents, taken: "shell" };
  }
  const survival = surviveLethalHit(context, target, damage);
  const hpLost = survival === null ? damage : target.currentHp - 1;
  target.currentHp -= hpLost;
  recordSetLoss(context, target, hpLost);
  return {
    events: [
      ...interruptCharge(context, target),
      {
        type: BattleEventType.SuperFangApplied,
        attackerId: caster.id,
        targetId: target.id,
        damage: hpLost,
      },
      ...(survival ?? []),
      ...faintEvents(target),
    ],
    taken: "body",
  };
}
