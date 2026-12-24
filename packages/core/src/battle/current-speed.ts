import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import type { Weather } from "../enums/weather";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { DEFAULT_STATUS_RULES, type StatusRules } from "../types/status-rules";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { effectiveBaseSpeed } from "./effective-base-speed";
import { effectiveCombatStats } from "./effective-combat-stats";
import { effectiveHeldItem } from "./effective-held-item";
import { activeHeldItemId } from "./field-global-system";
import { getFieldTerrainAt } from "./field-terrain-system";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { paradoxSpeedMultiplier } from "./paradox-boost";
import { getEffectiveStat, isMajorStatus } from "./stat-modifier";
import { tailwindSpeedMultiplier } from "./tailwind-system";
import { effectiveWeather, weatherUnder } from "./weather-system";

const SLOW_START_SPEED_MULTIPLIER = 0.5;

/** The board a Speed is read on. */
export interface SpeedContext {
  state: BattleState;
  abilityRegistry?: AbilityHandlerRegistry | undefined;
  itemRegistry?: HeldItemHandlerRegistry | undefined;
  statusRules?: StatusRules | undefined;
  /** In a forecast, a mon as the asker knows it. */
  asSeen?: ((pokemon: PokemonInstance) => PokemonInstance) | undefined;
}

/** What its status, its talent and the field do to a mon's Speed; its stages and its item are apart. */
function conditionSpeedMultiplier(context: SpeedContext, pokemon: PokemonInstance): number {
  return conditionSpeedMultipliers(context, pokemon).reduce((total, each) => total * each, 1);
}

function conditionSpeedMultipliers(context: SpeedContext, pokemon: PokemonInstance): number[] {
  return [statusSpeedMultiplier(context, pokemon), ...abilitySpeedMultipliers(context, pokemon)];
}

/**
 * What the same effects, Délestage included, weigh in the turn order: +1 for each that raises the Speed,
 * whether ×1.5 or ×2, -1 for each that lowers it. See `speedTempoMultiplier`.
 */
export function speedTempoStages(context: SpeedContext, pokemon: PokemonInstance): number {
  return conditionSpeedMultipliers(context, pokemon).reduce(
    (stages, multiplier) => stages + Math.sign(multiplier - 1),
    pokemon.unburdenActive ? 1 : 0,
  );
}

/** Paralysis halves the Speed; Pied Véloce (quick-feet) turns any major status into a boost. */
function statusSpeedMultiplier(
  { abilityRegistry, statusRules = DEFAULT_STATUS_RULES }: SpeedContext,
  pokemon: PokemonInstance,
): number {
  const boost = abilityRegistry?.getForPokemon(pokemon)?.statusSpeedBoost;
  if (boost && pokemon.statusEffects.some((status) => isMajorStatus(status.type))) {
    return boost.multiplier;
  }
  return pokemon.statusEffects.some((status) => status.type === StatusType.Paralyzed)
    ? statusRules.paralysis.speedMult
    : 1;
}

/** Surf Caudal (surge-surfer): what the terrain under the holder does to its Speed. */
export function terrainSpeedMultiplier(
  { state, abilityRegistry }: SpeedContext,
  pokemon: PokemonInstance,
): number {
  const boost = abilityRegistry?.getForPokemon(pokemon)?.terrainSpeedBoost;
  return boost !== undefined && getFieldTerrainAt(state, pokemon.position) === boost.terrain
    ? boost.multiplier
    : 1;
}

/** Glissade and the like under their weather; a Parapluie Solide keeps the sun and the rain off. */
export function weatherSpeedMultiplier(
  { state, abilityRegistry }: SpeedContext,
  pokemon: PokemonInstance,
  weather: Weather,
): number {
  const boost = abilityRegistry?.getForPokemon(pokemon)?.weatherSpeedBoost;
  const felt = weatherUnder(activeHeldItemId(state, pokemon), weather);
  return boost?.weather === felt ? boost.multiplier : 1;
}

/**
 * Glissade and the like under their weather, Surf Caudal on its terrain, Début Calme, Paléosynthèse
 * and Charge Quantique.
 */
function abilitySpeedMultipliers(context: SpeedContext, pokemon: PokemonInstance): number[] {
  const { state, abilityRegistry } = context;
  const handler = abilityRegistry?.getForPokemon(pokemon);
  if (!handler || pokemon.currentHp <= 0) {
    return [];
  }
  const weather = effectiveWeather(
    state,
    (mon) =>
      mon.currentHp > 0 && abilityRegistry?.getForPokemon(mon)?.suppressesWeatherEffects === true,
  );
  const { slowStartTurns = 0 } = handler;
  const slowStartMultiplier =
    (pokemon.abilityTurnCounter ?? 0) < slowStartTurns ? SLOW_START_SPEED_MULTIPLIER : 1;
  return [
    weatherSpeedMultiplier(context, pokemon, weather),
    terrainSpeedMultiplier(context, pokemon),
    slowStartMultiplier,
    paradoxSpeedMultiplier(state, pokemon, weather),
  ];
}

/** The Speed the panel shows: everything but the item, which the player may not have seen. */
export function speedWithoutItem(context: SpeedContext, pokemon: PokemonInstance): number {
  // Délestage, Permuvitesse, Poudre Vite act on the base Speed.
  const ownBase = pokemon.transformState?.baseSpeed ?? pokemon.baseStats.speed;
  const baseFactor = ownBase > 0 ? effectiveBaseSpeed(pokemon) / ownBase : 1;
  const staged = getEffectiveStat(
    effectiveCombatStats(pokemon).speed * baseFactor,
    pokemon.statStages[StatName.Speed],
  );
  return Math.floor(staged * conditionSpeedMultiplier(context, pokemon));
}

/**
 * The real Speed of a mon, for what compares two of them: the war of weathers, who goes first at the
 * same instant, Gyroballe and Boule Élek.
 */
export function currentSpeed(context: SpeedContext, mon: PokemonInstance): number {
  const pokemon = context.asSeen?.(mon) ?? mon;
  const item = effectiveHeldItem(context.state, pokemon, context.itemRegistry);
  const itemMultiplier = item?.actsLast === true ? 1 : (item?.onCtGainModify?.({ pokemon }) ?? 1);
  return Math.floor(
    speedWithoutItem(context, pokemon) *
      itemMultiplier *
      tailwindSpeedMultiplier(context.state, pokemon),
  );
}
