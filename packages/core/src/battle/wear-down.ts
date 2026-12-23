import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveBaseTypes } from "./effective-flying";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { applyOpponentStatDrop } from "./opponent-stat-drop";
import { restoreLoweredStats } from "./restore-lowered-stats";

export interface WearDownDependencies {
  pokemonTypesMap: Map<string, PokemonType[]>;
  abilityRegistry?: AbilityHandlerRegistry;
  itemRegistry?: HeldItemHandlerRegistry;
}

/**
 * Octoprise, Bombe au Sirop: the stages a lasting state takes away in the name of `sourceId`, Corps
 * Sain, Brume and the like permitting.
 */
export function wearDown(
  pokemon: PokemonInstance,
  sourceId: string | undefined,
  drops: readonly { stat: StatName; stages: number }[],
  state: BattleState,
  { pokemonTypesMap, abilityRegistry, itemRegistry }: WearDownDependencies,
): BattleEvent[] {
  const source = sourceId === undefined ? undefined : state.pokemon.get(sourceId);
  if (source === undefined) {
    return [];
  }
  const outcomes = drops.map(({ stat, stages }) =>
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
  const events = outcomes.flatMap((outcome) => outcome.events);
  if (outcomes.some(({ actualChange }) => actualChange < 0)) {
    events.push(...restoreLoweredStats(state, pokemon, itemRegistry));
  }
  return events;
}
