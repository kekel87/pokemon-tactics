import { Weather } from "../enums/weather";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { currentSpeed, type SpeedContext } from "./current-speed";
import { activeHeldItemId } from "./field-global-system";
import { applyWeatherWar, effectiveWeatherTurns, setWeather } from "./weather-system";

export interface WeatherSummon {
  setter: PokemonInstance;
  weather: Weather;
  baseTurns: number;
}

/** A standing weather only gives way to a setter at most as fast as the one who brought it; Vent mystérieux, to nobody. */
export function canImposeWeather(
  context: SpeedContext,
  setter: PokemonInstance,
  currentSetter: PokemonInstance | undefined,
): boolean {
  const { weather } = context.state;
  if (weather === Weather.None || weather === Weather.StrongWinds) {
    return weather === Weather.None;
  }
  return (
    currentSetter === undefined ||
    currentSpeed(context, setter) <= currentSpeed(context, currentSetter)
  );
}

/** The mon that brought the standing weather. */
export function weatherSetter(state: BattleState): PokemonInstance | undefined {
  return state.weatherSetterPokemonId ? state.pokemon.get(state.weatherSetterPokemonId) : undefined;
}

export function summonWeather(
  context: SpeedContext,
  { setter, weather, baseTurns }: WeatherSummon,
): BattleEvent[] {
  const { state } = context;
  if (state.weather === Weather.StrongWinds) {
    return [];
  }
  const turns = effectiveWeatherTurns(activeHeldItemId(state, setter), weather, baseTurns);
  if (
    state.weather === Weather.None ||
    state.weather === weather ||
    weather === Weather.StrongWinds
  ) {
    return setWeather(state, weather, turns, setter.id);
  }
  const currentSetter = weatherSetter(state);
  return applyWeatherWar(
    state,
    weather,
    currentSpeed(context, setter),
    currentSetter ? currentSpeed(context, currentSetter) : Number.POSITIVE_INFINITY,
    setter.id,
    turns,
  ).events;
}

/** Fastest first, so the slowest setter has the last word. On a Speed tie, the last one listed. */
export function summonWeathersBySpeed(
  context: SpeedContext,
  summons: readonly WeatherSummon[],
): BattleEvent[] {
  return [...summons]
    .sort(
      (first, second) => currentSpeed(context, second.setter) - currentSpeed(context, first.setter),
    )
    .flatMap((summon) => summonWeather(context, summon));
}
