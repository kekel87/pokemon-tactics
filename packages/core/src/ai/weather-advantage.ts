import type { BattleEngine } from "../battle/BattleEngine";
import { effectiveAbilityId } from "../battle/effective-ability";
import { effectiveMoveIds } from "../battle/effective-move-ids";
import { activeHeldItemId } from "../battle/field-global-system";
import {
  getWeatherAccuracyOverride,
  getWeatherBpModifier,
  getWeatherDefenseStatBoost,
  isWeatherDamageImmune,
  thrivesInSun,
  weatherDealsDamage,
  weatherUnder,
} from "../battle/weather-system";
import { Category } from "../enums/category";
import { HeldItemId } from "../enums/held-item-id";
import { StatName } from "../enums/stat-name";
import { Weather } from "../enums/weather";
import type { AiCapabilities } from "../types/ai-capabilities";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { asKnown, knownAbilityId, knownHeldItemId } from "./hidden-info";

/** What a weather changes for the holder of these abilities. */
const ABILITY_AFFINITY: ReadonlyMap<string, Partial<Record<Weather, number>>> = new Map([
  ["chlorophyll", { [Weather.Sun]: 1 }],
  ["solar-power", { [Weather.Sun]: 0.5 }],
  ["leaf-guard", { [Weather.Sun]: 0.5 }],
  ["harvest", { [Weather.Sun]: 0.5 }],
  ["flower-gift", { [Weather.Sun]: 1 }],
  ["swift-swim", { [Weather.Rain]: 1 }],
  ["rain-dish", { [Weather.Rain]: 0.5 }],
  ["hydration", { [Weather.Rain]: 0.5 }],
  ["dry-skin", { [Weather.Rain]: 0.5, [Weather.Sun]: -0.5 }],
  ["sand-rush", { [Weather.Sandstorm]: 1 }],
  ["sand-force", { [Weather.Sandstorm]: 1 }],
  ["sand-veil", { [Weather.Sandstorm]: 0.5 }],
  ["slush-rush", { [Weather.Snow]: 1 }],
  ["snow-cloak", { [Weather.Snow]: 0.5 }],
  ["ice-body", { [Weather.Snow]: 0.5 }],
]);

/** Récolte and Don Floral don't mind a Parapluie Solide. */
const HEEDLESS_OF_UMBRELLA: ReadonlySet<string> = new Set(["harvest", "flower-gift"]);

/** Ciel Gris and Air Lock: no weather does anything while the holder stands. */
const WEATHER_SUPPRESSORS: ReadonlySet<string> = new Set(["cloud-nine", "air-lock"]);

/** What `weather` is worth to one Pokemon: positive when it helps, negative when it hurts. */
function weatherAffinity(
  pokemon: PokemonInstance,
  abilityId: string | undefined,
  heldItemId: PokemonInstance["heldItemId"],
  weather: Weather,
  moveRegistry: ReadonlyMap<string, MoveDefinition>,
  engine: BattleEngine,
): number {
  const types = engine.getPokemonTypes(pokemon.id);
  const attacks = effectiveMoveIds(pokemon)
    .map((moveId) => moveRegistry.get(moveId))
    .filter(
      (move): move is MoveDefinition => move !== undefined && move.category !== Category.Status,
    );

  let affinity = 0;
  const powerOf = (move: MoveDefinition) =>
    thrivesInSun(move, weather) ? 1.5 : getWeatherBpModifier(move.type, weather);
  if (attacks.some((move) => powerOf(move) > 1)) {
    affinity += 1;
  } else if (attacks.some((move) => powerOf(move) < 1)) {
    affinity -= 0.5;
  }
  if (attacks.some((move) => getWeatherAccuracyOverride(move.id, weather) === 100)) {
    affinity += 0.5;
  }
  const felt = HEEDLESS_OF_UMBRELLA.has(abilityId ?? "")
    ? weather
    : weatherUnder(heldItemId, weather);
  affinity += ABILITY_AFFINITY.get(abilityId ?? "")?.[felt] ?? 0;
  // Bekaglaçon gets its ice head back when snow starts to fall.
  if (abilityId === "ice-face" && pokemon.awaitsSnow === true && weather === Weather.Snow) {
    affinity += 1;
  }
  if (
    getWeatherDefenseStatBoost(types, StatName.Defense, weather) > 1 ||
    getWeatherDefenseStatBoost(types, StatName.SpDefense, weather) > 1
  ) {
    affinity += 0.5;
  }
  if (
    weatherDealsDamage(weather) &&
    heldItemId !== HeldItemId.SafetyGoggles &&
    !isWeatherDamageImmune(types, weather)
  ) {
    affinity -= 0.5;
  }
  return affinity;
}

/**
 * What the setter's side gains over the others by replacing the standing weather with `weather`;
 * 0 when it would change nothing.
 */
export function weatherAdvantage(
  weather: Weather,
  setter: PokemonInstance,
  state: BattleState,
  moveRegistry: ReadonlyMap<string, MoveDefinition>,
  engine: BattleEngine,
  capabilities: AiCapabilities,
): number {
  if (
    state.weather === weather ||
    !engine.canImposeWeather(setter, (rival) => asKnown(rival, capabilities))
  ) {
    return 0;
  }
  let advantage = 0;
  for (const pokemon of state.pokemon.values()) {
    if (pokemon.currentHp <= 0) {
      continue;
    }
    const isAlly = pokemon.playerId === setter.playerId;
    const abilityId = isAlly ? effectiveAbilityId(pokemon) : knownAbilityId(pokemon, capabilities);
    const heldItemId =
      isAlly || knownHeldItemId(pokemon, capabilities) !== undefined
        ? activeHeldItemId(state, pokemon)
        : undefined;
    if (abilityId !== undefined && WEATHER_SUPPRESSORS.has(abilityId)) {
      return 0;
    }
    const affinity =
      weatherAffinity(pokemon, abilityId, heldItemId, weather, moveRegistry, engine) -
      weatherAffinity(pokemon, abilityId, heldItemId, state.weather, moveRegistry, engine);
    advantage += isAlly ? affinity : -affinity;
  }
  return advantage;
}
