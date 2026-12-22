import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { BattleState } from "../../types/battle-state";
import type { AbilityHandlerRegistry } from "../ability-handler-registry";
import { isHealBlocked } from "../heal-block-system";
import type { PhaseHandler, PhaseResult } from "../turn-pipeline";

const SEED_DRAIN_FRACTION = 1 / 8;

export function createSeededTickHandler(abilityRegistry?: AbilityHandlerRegistry): PhaseHandler {
  return (pokemonId: string, state: BattleState) =>
    seededTickHandler(pokemonId, state, abilityRegistry);
}

export function seededTickHandler(
  pokemonId: string,
  state: BattleState,
  abilityRegistry?: AbilityHandlerRegistry,
): PhaseResult {
  const pokemon = state.pokemon.get(pokemonId);
  const events: BattleEvent[] = [];

  if (!pokemon) {
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  }

  if (abilityRegistry?.getForPokemon(pokemon)?.blocksIndirectDamage) {
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  }

  const seededStatuses = pokemon.volatileStatuses.filter((v) => v.type === StatusType.Seeded);

  for (const seeded of seededStatuses) {
    const source = seeded.sourceId ? state.pokemon.get(seeded.sourceId) : undefined;

    if (source && source.currentHp <= 0) {
      pokemon.volatileStatuses = pokemon.volatileStatuses.filter((v) => v !== seeded);
      events.push({
        type: BattleEventType.StatusRemoved,
        targetId: pokemonId,
        status: StatusType.Seeded,
      });
      continue;
    }

    // The sower gains what its victim really loses.
    const drainAmount = Math.min(
      pokemon.currentHp,
      Math.max(1, Math.floor(pokemon.maxHp * SEED_DRAIN_FRACTION)),
    );
    pokemon.currentHp -= drainAmount;
    // Suintement (liquid-ooze): the sower loses what it should have gained, even under Anti-Soin.
    const backlash =
      source === undefined
        ? undefined
        : abilityRegistry
            ?.getForPokemon(pokemon)
            ?.onDrainAttempt?.({ self: pokemon, attacker: source, drainAmount });

    events.push({
      type: BattleEventType.DamageDealt,
      targetId: pokemonId,
      amount: drainAmount,
      effectiveness: 1,
      ...(source && !backlash?.redirect && !isHealBlocked(source) ? { drainedBy: source.id } : {}),
    });

    if (source && backlash?.redirect) {
      events.push(...backlash.events);
      if (abilityRegistry?.getForPokemon(source)?.blocksIndirectDamage) {
        continue;
      }
      source.currentHp = Math.max(0, source.currentHp - drainAmount);
      events.push({
        type: BattleEventType.DamageDealt,
        targetId: source.id,
        amount: drainAmount,
        effectiveness: 1,
      });
      if (source.currentHp <= 0) {
        events.push({ type: BattleEventType.PokemonKo, pokemonId: source.id, countdownStart: 0 });
      }
    } else if (source && source.currentHp > 0 && !isHealBlocked(source)) {
      const healAmount = Math.min(drainAmount, source.maxHp - source.currentHp);
      if (healAmount > 0) {
        source.currentHp += healAmount;
        events.push({
          type: BattleEventType.DamageDealt,
          targetId: source.id,
          amount: -healAmount,
          effectiveness: 1,
        });
      }
    }

    if (pokemon.currentHp <= 0) {
      events.push({ type: BattleEventType.PokemonKo, pokemonId: pokemon.id, countdownStart: 0 });
      return { events, skipAction: false, restrictActions: false, pokemonFainted: true };
    }
  }

  return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
}
