import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { type EffectContext, markStruck } from "../effect-handler-registry";
import { strikeShell } from "../first-hit-shell";
import { moveEffectiveness } from "../move-effectiveness";
import { storeDamage } from "../stored-damage";
import { strikeSubstituteInstead } from "../strike-substitute";

/** What Tout ou Rien takes off its target, 0 against an immune one. */
export function finalGambitDamage(caster: PokemonInstance, effectiveness: number): number {
  return effectiveness === 0 ? 0 : Math.max(1, Math.floor(caster.currentHp * effectiveness));
}

/**
 * Tout ou Rien (final-gambit): deals fixed damage equal to the caster's CURRENT HP to a single
 * target, then the caster faints (self-KO handled engine-side via `selfKoOnConnect`). The damage is
 * typed (Fighting): the full type chart applies, so a Ghost target is immune (0 damage → the move did
 * not connect → the caster survives, CT paid), and resistances/weaknesses scale the fixed amount
 * (parity with Showdown's Final Gambit, which routes fixed damage through the type chart).
 *
 * Divergence with Effort (`handle-endeavor`) is intentional (see the project memory graph): Effort is a pure
 * set-HP with no multipliers, while Tout ou Rien is a typed strike.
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

  const damage = finalGambitDamage(caster, effectiveness);
  const cloneEvents = strikeSubstituteInstead(context, target, damage, effectiveness);
  if (cloneEvents !== null) {
    return cloneEvents;
  }

  markStruck(context.shared, target);
  const shellEvents = strikeShell(context.abilityRegistry, target, caster, context.move);
  if (shellEvents !== null) {
    return shellEvents;
  }

  const applied = Math.min(damage, target.currentHp);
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
    { type: BattleEventType.DamageDealt, targetId: target.id, amount: applied, effectiveness },
    {
      type: BattleEventType.FinalGambitApplied,
      attackerId: caster.id,
      targetId: target.id,
      damage: applied,
    },
  ];

  if (target.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: target.id, countdownStart: 0 });
  }

  return events;
}
