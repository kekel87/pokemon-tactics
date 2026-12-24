import { Category } from "../enums/category";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { StatName } from "../enums/stat-name";
import { Weather } from "../enums/weather";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { effectiveCombatStats } from "./effective-combat-stats";
import { activeHeldItemId } from "./field-global-system";
import { getFieldTerrainAt } from "./field-terrain-system";
import { hitsDefense } from "./hits-defense";
import { getEffectiveStat } from "./stat-modifier";

const HADRON_ENGINE_MULTIPLIER = 5461 / 4096;
const PARADOX_STAT_MULTIPLIER = 1.3;

const PARADOX_SPEED_MULTIPLIER = 1.5;

const BOOSTABLE_STATS = [
  StatName.Attack,
  StatName.Defense,
  StatName.SpAttack,
  StatName.SpDefense,
  StatName.Speed,
] as const;
type ParadoxStat = (typeof BOOSTABLE_STATS)[number];

function isParadoxActive(
  state: BattleState,
  pokemon: PokemonInstance,
  activeWeather: Weather,
): boolean {
  const abilityId = effectiveAbilityId(pokemon);
  const boosterEnergy = activeHeldItemId(state, pokemon) === HeldItemId.BoosterEnergy;
  return (
    (abilityId === "protosynthesis" && (activeWeather === Weather.Sun || boosterEnergy)) ||
    (abilityId === "quark-drive" &&
      (getFieldTerrainAt(state, pokemon.position) === FieldTerrain.Electric || boosterEnergy))
  );
}

function highestStat(pokemon: PokemonInstance): ParadoxStat {
  const stats = effectiveCombatStats(pokemon);
  const worth = (stat: ParadoxStat) => getEffectiveStat(stats[stat], pokemon.statStages[stat]);
  return BOOSTABLE_STATS.reduce<ParadoxStat>(
    (best, stat) => (worth(stat) > worth(best) ? stat : best),
    StatName.Attack,
  );
}

/**
 * Paléosynthèse (protosynthesis, under sun) and Charge Quantique (quark-drive, standing on Electric
 * Terrain), or either one while holding Énergie Booster: the holder's highest stat, stages counted, ×1.3,
 * or its Speed ×1.5 when that stat is Speed. The four battle stats are read after the roll, because the
 * damage calc has no `state`.
 */
function paradoxBoostedStat(
  state: BattleState,
  pokemon: PokemonInstance,
  activeWeather: Weather,
): ParadoxStat | undefined {
  return pokemon.currentHp > 0 && isParadoxActive(state, pokemon, activeWeather)
    ? (pokemon.paradoxStat ?? highestStat(pokemon))
    : undefined;
}

/** The stat is picked as the talent wakes, and stays the same until it goes back to sleep. */
export function settleParadoxStat(
  state: BattleState,
  pokemon: PokemonInstance,
  activeWeather: Weather,
): void {
  pokemon.paradoxStat = paradoxBoostedStat(state, pokemon, activeWeather);
}

export function paradoxSpeedMultiplier(
  state: BattleState,
  pokemon: PokemonInstance,
  activeWeather: Weather,
): number {
  return paradoxBoostedStat(state, pokemon, activeWeather) === StatName.Speed
    ? PARADOX_SPEED_MULTIPLIER
    : 1;
}

/** Moteur à Hadrons (hadron-engine): Sp. Atk ×4/3 while the holder stands on Electric Terrain. */
export function hadronEngineMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
): number {
  return move.category === Category.Special &&
    effectiveAbilityId(attacker) === "hadron-engine" &&
    getFieldTerrainAt(state, attacker.position) === FieldTerrain.Electric
    ? HADRON_ENGINE_MULTIPLIER
    : 1;
}

export function paradoxBoostMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
  activeWeather: Weather,
): number {
  if (move.category === Category.Status) {
    return 1;
  }
  const physical = move.category === Category.Physical;
  let multiplier = 1;
  const attackerStat = paradoxBoostedStat(state, attacker, activeWeather);
  if (attackerStat === (physical ? StatName.Attack : StatName.SpAttack)) {
    multiplier *= PARADOX_STAT_MULTIPLIER;
  }
  const defenderStat = paradoxBoostedStat(state, defender, activeWeather);
  if (defenderStat === (hitsDefense(move) ? StatName.Defense : StatName.SpDefense)) {
    multiplier /= PARADOX_STAT_MULTIPLIER;
  }
  return multiplier;
}
