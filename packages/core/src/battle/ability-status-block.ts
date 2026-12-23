import type { StatusType } from "../enums/status-type";
import type { BlockResult } from "../types/ability-definition";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { effectiveWeather } from "./weather-system";

/** What the target's own ability answers to a status that no foe inflicts: the ground, drowsiness. */
export function abilityStatusBlock(
  state: BattleState,
  target: PokemonInstance,
  status: StatusType,
  abilityRegistry: AbilityHandlerRegistry | undefined,
): BlockResult {
  const ability = abilityRegistry?.getForPokemon(target);
  if (!ability?.onStatusBlocked) {
    return { blocked: false, events: [] };
  }
  const weather = effectiveWeather(
    state,
    (pokemon) =>
      pokemon.currentHp > 0 &&
      abilityRegistry?.getForPokemon(pokemon)?.suppressesWeatherEffects === true,
  );
  return ability.onStatusBlocked({ self: target, status, source: target, weather });
}
