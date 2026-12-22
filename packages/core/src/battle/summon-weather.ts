import { StatName } from "../enums/stat-name";
import { Weather } from "../enums/weather";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveCombatStats } from "./effective-combat-stats";
import { activeHeldItemId } from "./field-global-system";
import { getEffectiveStat } from "./stat-modifier";
import { applyWeatherWar, effectiveWeatherTurns, setWeather } from "./weather-system";

export interface WeatherSummon {
  setter: PokemonInstance;
  weather: Weather;
  baseTurns: number;
}

function setterSpeed(setter: PokemonInstance): number {
  return getEffectiveStat(effectiveCombatStats(setter).speed, setter.statStages[StatName.Speed]);
}

/** A standing weather only gives way to a setter at most as fast as the one who brought it. */
export function canImposeWeather(state: BattleState, setter: PokemonInstance): boolean {
  const currentSetter = state.weatherSetterPokemonId
    ? state.pokemon.get(state.weatherSetterPokemonId)
    : undefined;
  return (
    state.weather === Weather.None ||
    currentSetter === undefined ||
    setterSpeed(setter) <= setterSpeed(currentSetter)
  );
}

export function summonWeather(
  state: BattleState,
  { setter, weather, baseTurns }: WeatherSummon,
): BattleEvent[] {
  const turns = effectiveWeatherTurns(activeHeldItemId(state, setter), weather, baseTurns);
  if (state.weather === Weather.None || state.weather === weather) {
    return setWeather(state, weather, turns, setter.id);
  }
  const currentSetter = state.weatherSetterPokemonId
    ? state.pokemon.get(state.weatherSetterPokemonId)
    : undefined;
  return applyWeatherWar(
    state,
    weather,
    setterSpeed(setter),
    currentSetter ? setterSpeed(currentSetter) : Number.POSITIVE_INFINITY,
    setter.id,
    turns,
  ).events;
}

/** Fastest first, so the slowest setter has the last word. On a Speed tie, the last one listed. */
export function summonWeathersBySpeed(
  state: BattleState,
  summons: readonly WeatherSummon[],
): BattleEvent[] {
  return [...summons]
    .sort((first, second) => setterSpeed(second.setter) - setterSpeed(first.setter))
    .flatMap((summon) => summonWeather(state, summon));
}
