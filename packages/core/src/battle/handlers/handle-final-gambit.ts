import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { answerLastHit } from "../answer-last-hit";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { storeDamage } from "../stored-damage";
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

  markStruck(context.shared, target);
  const shellEvents = strikeShell(context.abilityRegistry, target, caster, context.move);
  if (shellEvents !== null) {
    return shellEvents;
  }

  const survival = surviveLethalHit(context, target, damage);
  const applied = survival === null ? Math.min(damage, target.currentHp) : target.currentHp - 1;
  target.currentHp -= applied;
  storeDamage(target, caster.id, applied);
  context.shared.lastDamageDealt += applied;

  const clock = context.state.actionCounter ?? 0;
  target.lastDamagedAtAction = clock;
  target.timesHit = (target.timesHit ?? 0) + 1;
  if (caster.playerId !== target.playerId) {
    target.lastDamagedByEnemyAtAction = clock;
  }
  target.lastHitBy = { attackerId: caster.id, moveId: context.move.id };

  const events: BattleEvent[] = [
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
  events.push(...answerLastHit(context, target, applied));
  if (target.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: target.id, countdownStart: 0 });
  }

  return events;
}
