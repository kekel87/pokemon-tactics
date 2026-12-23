import { BattleEventType } from "../../enums/battle-event-type";
import type { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { BattleState } from "../../types/battle-state";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { VolatileStatus } from "../../types/volatile-status";
import type { AbilityHandlerRegistry } from "../ability-handler-registry";
import { resolveBaseTypes } from "../effective-flying";
import type { HeldItemHandlerRegistry } from "../held-item-handler-registry";
import { applyOpponentStatDrop } from "../opponent-stat-drop";
import { restoreLoweredStats } from "../restore-lowered-stats";
import { trapReleaseEvents } from "../trap-kind";
import type { PhaseHandler, PhaseResult } from "../turn-pipeline";

interface TrappedTickDependencies {
  pokemonTypesMap: Map<string, PokemonType[]>;
  abilityRegistry?: AbilityHandlerRegistry;
  itemRegistry?: HeldItemHandlerRegistry;
}

/** Octoprise: the stages its holder takes away, Corps Sain, Brume and the like permitting. */
function wearDown(
  pokemon: PokemonInstance,
  trapped: VolatileStatus,
  state: BattleState,
  { pokemonTypesMap, abilityRegistry, itemRegistry }: TrappedTickDependencies,
): BattleEvent[] {
  const source = trapped.sourceId === undefined ? undefined : state.pokemon.get(trapped.sourceId);
  if (source === undefined) {
    return [];
  }
  const drops = (trapped.dropsPerTurn ?? []).map(({ stat, stages }) =>
    applyOpponentStatDrop({
      state,
      abilityRegistry,
      itemRegistry,
      target: pokemon,
      targetTypes: resolveBaseTypes(pokemon, pokemonTypesMap),
      source,
      sourceTypes: resolveBaseTypes(source, pokemonTypesMap),
      stat,
      stages,
    }),
  );
  const events = drops.flatMap((drop) => drop.events);
  if (drops.some(({ actualChange }) => actualChange < 0)) {
    events.push(...restoreLoweredStats(state, pokemon, itemRegistry));
  }
  return events;
}

export function createTrappedTickHandler(dependencies: TrappedTickDependencies): PhaseHandler {
  return (pokemonId, state) => tickTrapped(pokemonId, state, dependencies);
}

function tickTrapped(
  pokemonId: string,
  state: BattleState,
  dependencies: TrappedTickDependencies,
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

    events.push(...wearDown(pokemon, trapped, state, dependencies));

    if (trapped.damagePerTurn) {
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
