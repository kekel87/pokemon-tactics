import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { BattleState } from "../../types/battle-state";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { DEFAULT_STATUS_RULES, type StatusRules } from "../../types/status-rules";
import type { RandomFn } from "../../utils/prng";
import type { AbilityHandlerRegistry } from "../ability-handler-registry";
import type { PhaseHandler, PhaseResult } from "../turn-pipeline";

const TOXIC_COUNTER_MAX = 15;
/** Soin Poison (poison-heal) restores 1/8 of max HP per tick. */
const POISON_HEAL_FRACTION = 8;

function advanceToxicCounter(pokemon: PokemonInstance): void {
  pokemon.toxicCounter = Math.min(pokemon.toxicCounter + 1, TOXIC_COUNTER_MAX);
}
const BURN_DIVISOR = 16;
/** Ignifugé (heatproof): burn hurts half as much. */
const HEATPROOF_BURN_DIVISOR = 32;

function applyDot(pokemon: PokemonInstance, fraction: number, events: BattleEvent[]): boolean {
  const damage = Math.max(1, Math.floor(pokemon.maxHp / fraction));
  pokemon.currentHp = Math.max(0, pokemon.currentHp - damage);
  events.push({
    type: BattleEventType.DamageDealt,
    targetId: pokemon.id,
    amount: damage,
    effectiveness: 1,
  });

  if (pokemon.currentHp <= 0) {
    events.push({ type: BattleEventType.PokemonKo, pokemonId: pokemon.id, countdownStart: 0 });
    return true;
  }
  return false;
}

export function createStatusTickHandler(
  random: RandomFn = () => Math.random(),
  rules: StatusRules = DEFAULT_STATUS_RULES,
  abilityRegistry?: AbilityHandlerRegistry,
): PhaseHandler {
  return (pokemonId: string, state: BattleState) =>
    statusTickHandler(pokemonId, state, random, rules, abilityRegistry);
}

export function statusTickHandler(
  pokemonId: string,
  state: BattleState,
  random: RandomFn = () => Math.random(),
  rules: StatusRules = DEFAULT_STATUS_RULES,
  abilityRegistry?: AbilityHandlerRegistry,
): PhaseResult {
  const pokemon = state.pokemon.get(pokemonId);
  const emptyResult: PhaseResult = {
    events: [],
    skipAction: false,
    restrictActions: false,
    pokemonFainted: false,
  };

  if (!pokemon || pokemon.statusEffects.length === 0) {
    return emptyResult;
  }

  const status = pokemon.statusEffects[0];
  if (!status) {
    return emptyResult;
  }

  const events: BattleEvent[] = [];
  const holderAbility = abilityRegistry?.getForPokemon(pokemon);
  const blocksIndirect = holderAbility?.blocksIndirectDamage ?? false;
  // Soin Poison (poison-heal): poison restores 1/8 max HP instead of hurting.
  const isPoisoned =
    status.type === StatusType.Poisoned || status.type === StatusType.BadlyPoisoned;
  if (isPoisoned && holderAbility?.healsFromPoison === true) {
    if (status.type === StatusType.BadlyPoisoned) {
      advanceToxicCounter(pokemon);
    }
    const amount = Math.min(
      pokemon.maxHp - pokemon.currentHp,
      Math.max(1, Math.floor(pokemon.maxHp / POISON_HEAL_FRACTION)),
    );
    if (amount > 0) {
      pokemon.currentHp += amount;
      events.push(
        {
          type: BattleEventType.AbilityActivated,
          pokemonId,
          abilityId: holderAbility.id,
          targetIds: [pokemonId],
        },
        { type: BattleEventType.HpRestored, pokemonId, amount },
      );
    }
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  }

  switch (status.type) {
    case StatusType.Burned: {
      if (blocksIndirect) {
        return emptyResult;
      }
      const fainted = applyDot(
        pokemon,
        holderAbility?.halvesBurnDamage === true ? HEATPROOF_BURN_DIVISOR : BURN_DIVISOR,
        events,
      );
      return { events, skipAction: false, restrictActions: false, pokemonFainted: fainted };
    }

    case StatusType.Poisoned: {
      if (blocksIndirect) {
        return emptyResult;
      }
      const fainted = applyDot(pokemon, 8, events);
      return { events, skipAction: false, restrictActions: false, pokemonFainted: fainted };
    }

    case StatusType.BadlyPoisoned: {
      if (blocksIndirect) {
        advanceToxicCounter(pokemon);
        return emptyResult;
      }
      advanceToxicCounter(pokemon);
      const damage = Math.max(1, Math.floor((pokemon.maxHp * pokemon.toxicCounter) / 16));
      pokemon.currentHp = Math.max(0, pokemon.currentHp - damage);
      events.push({
        type: BattleEventType.DamageDealt,
        targetId: pokemon.id,
        amount: damage,
        effectiveness: 1,
      });
      if (pokemon.currentHp <= 0) {
        events.push({ type: BattleEventType.PokemonKo, pokemonId: pokemon.id, countdownStart: 0 });
        return { events, skipAction: false, restrictActions: false, pokemonFainted: true };
      }
      return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
    }

    case StatusType.Asleep: {
      if (status.remainingTurns !== null && status.remainingTurns > 0) {
        status.remainingTurns--;
      }
      if (status.remainingTurns === 0) {
        pokemon.statusEffects = pokemon.statusEffects.filter((s) => s !== status);
        if (status.shortenedByAbilityId) {
          events.push({
            type: BattleEventType.AbilityActivated,
            pokemonId,
            abilityId: status.shortenedByAbilityId,
            targetIds: [pokemonId],
          });
        }
        events.push({
          type: BattleEventType.StatusRemoved,
          targetId: pokemonId,
          status: status.type,
        });
        return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
      }
      return { events, skipAction: true, restrictActions: false, pokemonFainted: false };
    }

    case StatusType.Frozen: {
      const turnsFrozen = (status.turnsApplied ?? 0) + 1;
      status.turnsApplied = turnsFrozen;
      const thawRoll = random();
      if (thawRoll < rules.freeze.thawRate || turnsFrozen >= rules.freeze.maxTurns) {
        pokemon.statusEffects = pokemon.statusEffects.filter((s) => s !== status);
        events.push({
          type: BattleEventType.StatusRemoved,
          targetId: pokemonId,
          status: status.type,
        });
        return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
      }
      return { events, skipAction: true, restrictActions: false, pokemonFainted: false };
    }

    case StatusType.Paralyzed: {
      const procRoll = random();
      if (procRoll < rules.paralysis.skipRate) {
        return { events, skipAction: false, restrictActions: true, pokemonFainted: false };
      }
      return emptyResult;
    }

    default:
      return emptyResult;
  }
}
