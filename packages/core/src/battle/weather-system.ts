import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { Weather } from "../enums/weather";
import type { AbilityDefinition, AbilityHandler } from "../types/ability-definition";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { TypeChart } from "../types/type-chart";

export const WEATHER_DEFAULT_DURATION = 5;
export const WEATHER_EXTENDED_DURATION = 8;
export const WEATHER_DAMAGE_FRACTION = 1 / 16;

const WEATHER_EXTENDER_ITEM: Partial<Record<Weather, HeldItemId>> = {
  [Weather.Sun]: HeldItemId.HeatRock,
  [Weather.Rain]: HeldItemId.DampRock,
  [Weather.Sandstorm]: HeldItemId.SmoothRock,
  [Weather.Snow]: HeldItemId.IcyRock,
};

export function effectiveWeatherTurns(
  setterHeldItemId: HeldItemId | undefined,
  weather: Weather,
  baseTurns: number,
): number {
  if (setterHeldItemId !== undefined && WEATHER_EXTENDER_ITEM[weather] === setterHeldItemId) {
    return WEATHER_EXTENDED_DURATION;
  }
  return baseTurns;
}

export function setWeather(
  state: BattleState,
  weather: Weather,
  turns: number = WEATHER_DEFAULT_DURATION,
  setterPokemonId?: string,
): BattleEvent[] {
  state.weather = weather;
  state.weatherTurnsRemaining = weather === Weather.None ? 0 : turns;
  state.weatherSetterPokemonId = setterPokemonId;
  if (weather === Weather.None) {
    return [];
  }
  return [
    {
      type: BattleEventType.WeatherSet,
      weather,
      turns,
      setterPokemonId,
    },
  ];
}

export function clearWeather(state: BattleState): BattleEvent[] {
  const previousWeather = state.weather;
  if (previousWeather === Weather.None) {
    return [];
  }
  state.weather = Weather.None;
  state.weatherTurnsRemaining = 0;
  state.weatherSetterPokemonId = undefined;
  return [{ type: BattleEventType.WeatherCleared, weather: previousWeather }];
}

export function decrementWeatherTimer(state: BattleState): BattleEvent[] {
  if (state.weather === Weather.None || state.weatherTurnsRemaining <= 0) {
    return [];
  }
  state.weatherTurnsRemaining -= 1;
  if (state.weatherTurnsRemaining <= 0) {
    return clearWeather(state);
  }
  return [];
}

export function isWeatherDamageImmune(pokemonTypes: PokemonType[], weather: Weather): boolean {
  if (weather === Weather.Sandstorm) {
    return (
      pokemonTypes.includes(PokemonType.Rock) ||
      pokemonTypes.includes(PokemonType.Ground) ||
      pokemonTypes.includes(PokemonType.Steel)
    );
  }
  return false;
}

/** Envelocape, Voile Sable, Garde Magik…: the sandstorm does not hurt the holder. */
export function resistsWeatherDamage(ability: AbilityDefinition | undefined): boolean {
  return ability?.immuneToWeatherDamage === true || ability?.blocksIndirectDamage === true;
}

export function weatherDealsDamage(weather: Weather): boolean {
  return weather === Weather.Sandstorm;
}

export function computeWeatherDamage(maxHp: number): number {
  return Math.max(1, Math.floor(maxHp * WEATHER_DAMAGE_FRACTION));
}

export function getWeatherBpModifier(moveType: PokemonType, weather: Weather): number {
  if (weather === Weather.Sun) {
    if (moveType === PokemonType.Fire) {
      return 1.5;
    }
    if (moveType === PokemonType.Water) {
      return 0.5;
    }
  }
  if (weather === Weather.Rain) {
    if (moveType === PokemonType.Water) {
      return 1.5;
    }
    if (moveType === PokemonType.Fire) {
      return 0.5;
    }
  }
  return 1.0;
}

/** The weather as the holder of `heldItemId` feels it: a Parapluie Solide keeps the sun and the rain off. */
export function weatherUnder(heldItemId: HeldItemId | undefined, weather: Weather): Weather {
  const isSheltered =
    heldItemId === HeldItemId.UtilityUmbrella &&
    (weather === Weather.Sun || weather === Weather.Rain);
  return isSheltered ? Weather.None : weather;
}

/** Croissance (growth) as it plays under `weather`: its stages double in the sun. */
export function withWeatherStages(move: MoveDefinition, weather: Weather): MoveDefinition {
  const changes = move.effects.some(
    (effect) =>
      effect.kind === EffectKind.StatChange && effect.stagesInWeather?.[weather] !== undefined,
  );
  if (!changes) {
    return move;
  }
  return {
    ...move,
    effects: move.effects.map((effect) =>
      effect.kind === EffectKind.StatChange
        ? { ...effect, stages: effect.stagesInWeather?.[weather] ?? effect.stages }
        : effect,
    ),
  };
}

const SHELTERED_CHARTS = new WeakMap<TypeChart, TypeChart>();

/** Vent mystérieux: what strikes the Flying type hard strikes it like any other. */
export function shelteringFliers(typeChart: TypeChart): TypeChart {
  const known = SHELTERED_CHARTS.get(typeChart);
  if (known !== undefined) {
    return known;
  }
  const sheltered = Object.fromEntries(
    Object.entries(typeChart).map(([attackType, matchups]) => [
      attackType,
      { ...matchups, [PokemonType.Flying]: Math.min(1, matchups[PokemonType.Flying] ?? 1) },
    ]),
  ) as TypeChart;
  SHELTERED_CHARTS.set(typeChart, sheltered);
  return sheltered;
}

/** The weather a mon uses its moves under: the sun follows the ones of Méga-Soleil (mega-sol). */
export function weatherOfMoves(ability: AbilityHandler | undefined, weather: Weather): Weather {
  return ability?.movesFeelSun === true ? Weather.Sun : weather;
}

/** Hydrovapeur (hydro-steam) gains from the sun what other Water moves lose to it. */
export function thrivesInSun(move: MoveDefinition, weather: Weather): boolean {
  return move.id === "hydro-steam" && weather === Weather.Sun;
}

const WEATHER_ACCURACY_TABLE: Record<string, Partial<Record<Weather, number>>> = {
  thunder: { [Weather.Sun]: 50, [Weather.Rain]: 100 },
  hurricane: { [Weather.Sun]: 50, [Weather.Rain]: 100 },
  blizzard: { [Weather.Snow]: 100 },
  // Typhon Pyrosable, Fulgurant and Hivernal never miss in rain, like Fatal-Foudre.
  "sandsear-storm": { [Weather.Rain]: 100 },
  "wildbolt-storm": { [Weather.Rain]: 100 },
  "bleakwind-storm": { [Weather.Rain]: 100 },
};

export function getWeatherAccuracyOverride(moveId: string, weather: Weather): number | undefined {
  return WEATHER_ACCURACY_TABLE[moveId]?.[weather];
}

export function getWeatherDefenseStatBoost(
  pokemonTypes: PokemonType[],
  stat: StatName,
  weather: Weather,
): number {
  if (weather === Weather.Sandstorm && stat === StatName.SpDefense) {
    if (pokemonTypes.includes(PokemonType.Rock)) {
      return 1.5;
    }
  }
  if (weather === Weather.Snow && stat === StatName.Defense) {
    if (pokemonTypes.includes(PokemonType.Ice)) {
      return 1.5;
    }
  }
  return 1.0;
}

export function getWeatherBallType(weather: Weather): PokemonType {
  switch (weather) {
    case Weather.Sun:
      return PokemonType.Fire;
    case Weather.Rain:
      return PokemonType.Water;
    case Weather.Sandstorm:
      return PokemonType.Rock;
    case Weather.Snow:
      return PokemonType.Ice;
    default:
      return PokemonType.Normal;
  }
}

export function getWeatherBallBp(weather: Weather, basePower = 50): number {
  return getWeatherBallType(weather) === PokemonType.Normal ? basePower : basePower * 2;
}

export function shouldBlockFreezeInSun(weather: Weather): boolean {
  return weather === Weather.Sun;
}

export interface WeatherWarResult {
  applied: boolean;
  events: BattleEvent[];
}

export function applyWeatherWar(
  state: BattleState,
  newWeather: Weather,
  newSetterSpeed: number,
  currentSetterSpeed: number,
  newSetterPokemonId: string,
  turns: number,
): WeatherWarResult {
  if (state.weather === Weather.None) {
    return { applied: true, events: setWeather(state, newWeather, turns, newSetterPokemonId) };
  }
  if (newSetterSpeed <= currentSetterSpeed) {
    const previousWeather = state.weather;
    const events: BattleEvent[] = [
      {
        type: BattleEventType.WeatherWar,
        previousWeather,
        newWeather,
        winnerPokemonId: newSetterPokemonId,
      },
      ...setWeather(state, newWeather, turns, newSetterPokemonId),
    ];
    return { applied: true, events };
  }
  return { applied: false, events: [] };
}

export function hasSuppressWeatherActive(
  state: BattleState,
  abilityLookup: (pokemon: PokemonInstance) => boolean,
): boolean {
  for (const pokemon of state.pokemon.values()) {
    if (pokemon.currentHp <= 0) {
      continue;
    }
    if (abilityLookup(pokemon)) {
      return true;
    }
  }
  return false;
}

export function effectiveWeather(
  state: BattleState,
  abilityLookup: (pokemon: PokemonInstance) => boolean,
): Weather {
  if (hasSuppressWeatherActive(state, abilityLookup)) {
    return Weather.None;
  }
  return state.weather;
}
