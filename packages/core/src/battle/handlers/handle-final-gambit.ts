import { trainerDamage } from "../../adventure/battle/adventure-battle-state";
import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { answerLastHit } from "../answer-last-hit";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { moveEffectiveness } from "../move-effectiveness";
import { storeDamage } from "../stored-damage";
import { strikeSubstituteInstead } from "../strike-substitute";
import { surviveLethalHit } from "../survive-lethal-hit";

/** What Tout ou Rien takes off its target: the caster's HP whatever the types, 0 against an immune one. */
export function finalGambitDamage(caster: PokemonInstance, effectiveness: number): number {
  return effectiveness === 0 ? 0 : caster.currentHp;
}

/**
 * Tout ou Rien (final-gambit): deals fixed damage equal to the caster's CURRENT HP to a single
 * target, then the caster faints (self-KO handled engine-side via `selfKoOnConnect`). As in the real
 * games, only the immunity of its Fighting type counts: a Ghost target takes nothing (the move did
 * not connect → the caster survives, CT paid); weaknesses and resistances change nothing.
 */
export function handleFinalGambit(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target || target.currentHp <= 0) {
    return [];
  }

  const effectiveness = moveEffectiveness(
    context.state,
    context.typeChart,
    context.move,
    context.abilityRegistry?.getForPokemon(caster)?.id,
    target,
    context.targetTypesMap.get(target.id) ?? [],
  );

  // Immune (Ghost): report "no effect" and deal nothing. The caster does NOT connect, so the
  // engine's `selfKoOnConnect` leaves it alive.
  if (effectiveness === 0) {
    return [
      { type: BattleEventType.DamageDealt, targetId: target.id, amount: 0, effectiveness: 0 },
    ];
  }

  const damage = trainerDamage(target, finalGambitDamage(caster, effectiveness));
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
