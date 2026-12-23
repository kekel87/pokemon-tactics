import { StatName } from "../enums/stat-name";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveCombatStats } from "./effective-combat-stats";
import { getEffectiveStat } from "./stat-modifier";

/** The Speed that settles who goes first when several mons act at the same instant. */
export function currentSpeed(pokemon: PokemonInstance): number {
  return getEffectiveStat(effectiveCombatStats(pokemon).speed, pokemon.statStages[StatName.Speed]);
}
