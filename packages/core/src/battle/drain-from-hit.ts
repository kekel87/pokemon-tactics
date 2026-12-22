import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { EffectContext } from "./effect-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";
import { isHealBlocked } from "./heal-block-system";

/**
 * Heals the user of a draining move right after each hit, before the target's retaliation (Casque
 * Brut, Peau Dure…): the drain can save a user the retaliation would knock out (Showdown order).
 */
export function drainFromHit(
  context: EffectContext,
  target: PokemonInstance,
  damageDealt: number,
): BattleEvent[] {
  const drain = context.move.effects.find((effect) => effect.kind === EffectKind.Drain);
  const pokemon = context.attacker;
  if (drain === undefined || damageDealt <= 0 || pokemon.currentHp <= 0) {
    return [];
  }

  const drainAmount = Math.max(1, Math.floor(damageDealt * drain.fraction));

  // Suintement (liquid-ooze): draining the holder backfires — the drainer takes the would-be heal
  // as damage instead. Resolves before Heal Block (the backlash lands regardless of heal status).
  const drainResult = context.abilityRegistry
    ?.getForPokemon(target)
    ?.onDrainAttempt?.({ self: target, attacker: pokemon, drainAmount });
  if (drainResult?.redirect) {
    const events: BattleEvent[] = [...drainResult.events];
    // Garde Magik (magic-guard) shields the drainer from the backlash.
    if (context.abilityRegistry?.getForPokemon(pokemon)?.blocksIndirectDamage) {
      return events;
    }
    pokemon.currentHp = Math.max(0, pokemon.currentHp - drainAmount);
    events.push({
      type: BattleEventType.DamageDealt,
      targetId: pokemon.id,
      amount: drainAmount,
      effectiveness: 1,
    });
    if (pokemon.currentHp <= 0) {
      events.push({ type: BattleEventType.PokemonKo, pokemonId: pokemon.id, countdownStart: 0 });
    }
    return events;
  }

  // Anti-Soin (Heal Block): the damage already landed; only the heal portion is suppressed.
  if (isHealBlocked(pokemon)) {
    return [{ type: BattleEventType.HealPrevented, pokemonId: pokemon.id }];
  }

  const missing = pokemon.maxHp - pokemon.currentHp;
  if (missing <= 0) {
    return [];
  }

  // Grosse Racine (big-root): boosts HP recovered from draining moves. The redirected backlash
  // (Suintement) and the Heal Block suppression above are unaffected — only the heal portion grows.
  const drainHealMultiplier =
    effectiveHeldItem(context.state, pokemon, context.itemRegistry)?.onDrainHealModify?.() ?? 1;
  const boostedDrain =
    drainHealMultiplier === 1 ? drainAmount : Math.floor(drainAmount * drainHealMultiplier);

  const healed = Math.min(missing, boostedDrain);
  pokemon.currentHp += healed;

  return [{ type: BattleEventType.HpRestored, pokemonId: pokemon.id, amount: healed }];
}
