import type { StatusType } from "../enums/status-type";
import type { BlockResult } from "../types/ability-definition";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { activeHeldItemId } from "./field-global-system";
import { statusVeilBlock } from "./veil-system";
import { effectiveWeather, weatherUnder } from "./weather-system";

/**
 * What the target's own ability, or the veil of a teammate, answers to a status that no foe inflicts:
 * the ground, drowsiness.
 */
export function abilityStatusBlock(
  state: BattleState,
  target: PokemonInstance,
  status: StatusType,
  abilityRegistry: AbilityHandlerRegistry | undefined,
): BlockResult {
  const ability = abilityRegistry?.getForPokemon(target);
  if (!ability?.onStatusBlocked) {
    return veilBlock(state, target, status);
  }
  const weather = effectiveWeather(
    state,
    (pokemon) =>
      pokemon.currentHp > 0 &&
      abilityRegistry?.getForPokemon(pokemon)?.suppressesWeatherEffects === true,
  );
  const own = ability.onStatusBlocked({
    self: target,
    status,
    source: target,
    weather: weatherUnder(activeHeldItemId(state, target), weather),
  });
  return own.blocked ? own : veilBlock(state, target, status);
}

function veilBlock(state: BattleState, target: PokemonInstance, status: StatusType): BlockResult {
  const events = statusVeilBlock(state, target, status, null);
  return { blocked: events !== undefined, events: events ?? [] };
}
