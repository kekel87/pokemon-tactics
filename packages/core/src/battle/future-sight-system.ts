import { trainerDamage } from "../adventure/battle/adventure-battle-state";
import { Category } from "../enums/category";
import type { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PendingStrike } from "../types/pending-strike";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { TypeChart } from "../types/type-chart";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { getStab, getTypeEffectiveness } from "./damage-calculator";
import { effectiveCombatStats } from "./effective-combat-stats";
import { resolveBaseTypes } from "./effective-flying";
import { EXPOSED_DAMAGE_MULTIPLIER, isExposed } from "./exposed";
import { losesTypeImmunities } from "./field-global-system";
import { breakShell, intactShell } from "./first-hit-shell";
import { getEffectiveStat } from "./stat-modifier";
import { storeDamage } from "./stored-damage";

export const STRIKE_LOWEST_ROLL = 0.85;

export interface FutureSightOffenseSnapshot {
  attacker: PokemonInstance;
  attackerTypes: PokemonType[];
  moveType: PokemonType;
  power: number;
}

/**
 * Builds the frozen-offense payload for a Prescience strike from the caster's state at cast: the
 * effective Special Attack (base stat with stages) and the STAB multiplier from the caster's types.
 * Canon "no boosts from item/Ability once the user is gone" is honoured implicitly — only these two
 * scalars are frozen, no item/ability hooks are replayed at landing.
 */
export function freezeOffense(
  snapshot: FutureSightOffenseSnapshot,
): PendingStrike["frozenOffense"] {
  const specialAttack = getEffectiveStat(
    effectiveCombatStats(snapshot.attacker).spAttack,
    snapshot.attacker.statStages[StatName.SpAttack] ?? 0,
  );
  return {
    level: snapshot.attacker.level,
    specialAttack,
    power: snapshot.power,
    moveType: snapshot.moveType,
    stabMultiplier: getStab(snapshot.moveType, snapshot.attackerTypes),
  };
}

/** True when a Prescience strike is already locked on this tile (canon "one per slot"). */
export function hasStrikeOnTile(state: BattleState, tile: Position): boolean {
  return state.pendingStrikes.some(
    (strike) => strike.centerPosition.x === tile.x && strike.centerPosition.y === tile.y,
  );
}

/**
 * Computes the special damage a frozen-offense strike deals to a single defender. Mirrors the core
 * of the damage calculator (caster level, special split, STAB, type effectiveness, fixed roll) but
 * with the attacker side frozen and no item/ability/crit modifiers. Charge Glaive leaves its user open
 * to it too. Returns 0 on an immune defender.
 */
export function computeStrikeDamage(
  frozenOffense: PendingStrike["frozenOffense"],
  defender: PokemonInstance,
  defenderTypes: PokemonType[],
  typeChart: TypeChart,
  roll: number,
  negatesImmunities = false,
): number {
  const effectiveness = getTypeEffectiveness(
    frozenOffense.moveType,
    defenderTypes,
    typeChart,
    undefined,
    false,
    false,
    negatesImmunities,
  );
  if (effectiveness === 0) {
    return 0;
  }
  const effectiveDefense = getEffectiveStat(
    effectiveCombatStats(defender).spDefense,
    defender.statStages[StatName.SpDefense] ?? 0,
  );
  const adjustedPower = Math.max(1, frozenOffense.power);
  const baseDamage = Math.floor(
    (((2 * frozenOffense.level) / 5 + 2) * adjustedPower * frozenOffense.specialAttack) /
      effectiveDefense /
      50 +
      2,
  );
  const exposure = isExposed(defender) ? EXPOSED_DAMAGE_MULTIPLIER : 1;
  return Math.max(
    1,
    Math.floor(baseDamage * frozenOffense.stabMultiplier * effectiveness * roll * exposure),
  );
}

/** A single landing resolution: who was hit, how much, and who fainted. */
export interface StrikeLanding {
  strike: PendingStrike;
  hits: { pokemonId: string; damage: number; fainted: boolean }[];
  /** Fantômasque broken in place of the strike. */
  shellEvents: BattleEvent[];
}

export interface FutureSightTickDeps {
  typeChart: TypeChart;
  pokemonTypesMap: Map<string, PokemonType[]>;
  random: RandomFn;
  abilityRegistry?: AbilityHandlerRegistry;
}

/**
 * Advances every Prescience strike owned by `casterId` by one of the caster's turns. Strikes that
 * reach 0 land: each living Pokemon within the AoE (Manhattan radius of the locked tile, friendly
 * fire included) takes frozen-offense damage computed against its live defense. Mutates HP and
 * removes resolved strikes from state. Returns the landings (empty array if nothing resolved this
 * turn). Called from the engine on both the caster's live turn and its ghost turns (post-KO).
 */
export function tickFutureSightStrikesForCaster(
  state: BattleState,
  casterId: string,
  deps: FutureSightTickDeps,
): StrikeLanding[] {
  const landings: StrikeLanding[] = [];
  const survivors: PendingStrike[] = [];

  for (const strike of state.pendingStrikes) {
    if (strike.casterId !== casterId) {
      survivors.push(strike);
      continue;
    }
    strike.turnsRemaining -= 1;
    if (strike.turnsRemaining > 0) {
      survivors.push(strike);
      continue;
    }
    landings.push(resolveLanding(state, strike, deps));
  }

  state.pendingStrikes = survivors;
  return landings;
}

function resolveLanding(
  state: BattleState,
  strike: PendingStrike,
  deps: FutureSightTickDeps,
): StrikeLanding {
  const hits: StrikeLanding["hits"] = [];
  const shellEvents: BattleEvent[] = [];
  for (const pokemon of state.pokemon.values()) {
    if (pokemon.currentHp <= 0) {
      continue;
    }
    if (manhattanDistance(strike.centerPosition, pokemon.position) > strike.radius) {
      continue;
    }
    const defenderTypes = resolveBaseTypes(pokemon, deps.pokemonTypesMap);
    const roll = deps.random() * 0.15 + STRIKE_LOWEST_ROLL;
    const strikeDamage = computeStrikeDamage(
      strike.frozenOffense,
      pokemon,
      defenderTypes,
      deps.typeChart,
      roll,
      losesTypeImmunities(state, pokemon),
    );
    if (strikeDamage <= 0) {
      continue;
    }
    const shell = intactShell(deps.abilityRegistry, pokemon, null, { category: Category.Special });
    if (shell !== null) {
      shellEvents.push(...breakShell(pokemon, shell));
    }
    const damage = trainerDamage(pokemon, shell?.damage ?? strikeDamage);
    const hpLost = Math.min(pokemon.currentHp, damage);
    pokemon.currentHp -= hpLost;
    // What a broken shell costs is not a blow Patience gives back.
    if (shell === null) {
      storeDamage(pokemon, strike.casterId, hpLost);
    }
    hits.push({ pokemonId: pokemon.id, damage, fainted: pokemon.currentHp <= 0 });
  }
  return { strike, hits, shellEvents };
}
