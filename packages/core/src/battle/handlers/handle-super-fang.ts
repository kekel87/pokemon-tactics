import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { PokemonInstance } from "../../types/pokemon-instance";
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
  while (hitsLanded < hits && target.currentHp > 0) {
    const hpBefore = target.currentHp;
    const { events: strikeEvents, isShellHit } = strikeOnce(context, target);
    events.push(...strikeEvents);
    hpLost += isShellHit ? 0 : hpBefore - target.currentHp;
    hitsLanded++;
  }
  if (hits > 1 && hitsLanded > 0) {
    events.push({
      type: BattleEventType.MultiHitComplete,
      attackerId: context.attacker.id,
      targetId: target.id,
      totalHits: hitsLanded,
    });
  }
  return [...events, ...answerLastHit(context, target, hpLost), ...faintEvents(target)];
}

/** One bite: a Clone or a shell takes it whole for its holder. */
function strikeOnce(
  context: EffectContext,
  target: PokemonInstance,
): { events: BattleEvent[]; isShellHit: boolean } {
  const caster = context.attacker;
  const damage = trainerDamage(target, Math.max(1, Math.floor(target.currentHp / 2)));
  const cloneEvents = strikeSubstituteInstead(context, target, damage);
  if (cloneEvents !== null) {
    return { events: cloneEvents, isShellHit: false };
  }
  markStruck(context.shared, target);
  const shellEvents = strikeShell(context.abilityRegistry, target, caster, context.move);
  if (shellEvents !== null) {
    return { events: shellEvents, isShellHit: true };
  }
  const survival = surviveLethalHit(context, target, damage);
  const hpLost = survival === null ? damage : target.currentHp - 1;
  target.currentHp -= hpLost;
  recordSetLoss(context, target, hpLost);
  return {
    events: [
      {
        type: BattleEventType.SuperFangApplied,
        attackerId: caster.id,
        targetId: target.id,
        damage: hpLost,
      },
      ...(survival ?? []),
    ],
    isShellHit: false,
  };
}
