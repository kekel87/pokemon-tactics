import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { BattleState } from "../../types/battle-state";
import { trapReleaseEvents } from "../trap-kind";
import type { PhaseHandler, PhaseResult } from "../turn-pipeline";
import { type WearDownDependencies, wearDown } from "../wear-down";

export function createTrappedTickHandler(dependencies: WearDownDependencies): PhaseHandler {
  return (pokemonId, state) => tickTrapped(pokemonId, state, dependencies);
}

function tickTrapped(
  pokemonId: string,
  state: BattleState,
  dependencies: WearDownDependencies,
): PhaseResult {
  const pokemon = state.pokemon.get(pokemonId);
  const events: BattleEvent[] = [];

  if (!pokemon) {
    return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
  }

  const trappedStatuses = pokemon.volatileStatuses.filter((v) => v.type === StatusType.Trapped);

  for (const trapped of trappedStatuses) {
    if (trapped.remainingTurns > 0) {
      trapped.remainingTurns--;
    }

    if (trapped.remainingTurns === 0) {
      pokemon.volatileStatuses = pokemon.volatileStatuses.filter((v) => v !== trapped);
      events.push(...trapReleaseEvents(pokemon));
      continue;
    }

    events.push(
      ...wearDown(pokemon, trapped.sourceId, trapped.dropsPerTurn ?? [], state, dependencies),
    );

    const isSpared =
      dependencies.abilityRegistry?.getForPokemon(pokemon)?.blocksIndirectDamage === true;
    if (trapped.damagePerTurn && !isSpared) {
      const damage = Math.max(1, Math.floor(pokemon.maxHp * trapped.damagePerTurn));
      pokemon.currentHp = Math.max(0, pokemon.currentHp - damage);
      events.push({
        type: BattleEventType.DamageDealt,
        targetId: pokemonId,
        amount: damage,
        effectiveness: 1,
      });

      if (pokemon.currentHp <= 0) {
        events.push({ type: BattleEventType.PokemonKo, pokemonId: pokemon.id, countdownStart: 0 });
        return { events, skipAction: false, restrictActions: false, pokemonFainted: true };
      }
    }
  }

  return { events, skipAction: false, restrictActions: false, pokemonFainted: false };
}
