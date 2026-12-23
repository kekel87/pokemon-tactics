import { Category } from "../enums/category";
import { FieldTerrain } from "../enums/field-terrain";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { ignoresBreakableAbilities } from "./ability-suppression";
import { effectiveAbilityId } from "./effective-ability";
import { getFieldTerrainAt } from "./field-terrain-system";

const GRASS_PELT_DEFENSE_MULTIPLIER = 1.5;

/**
 * Toison Herbue (grass-pelt): the holder's Defense ×1.5 while it stands on a Grassy Terrain tile, so
 * a move that hits Defense deals ÷1.5, after the roll. Brise Moule goes through it (breakable).
 */
export function grassPeltMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
): number {
  const hitsDefense = move.category === Category.Physical || move.hitsPhysicalDefense === true;
  if (
    !hitsDefense ||
    effectiveAbilityId(defender) !== "grass-pelt" ||
    ignoresBreakableAbilities(attacker, defender, move) ||
    getFieldTerrainAt(state, defender.position) !== FieldTerrain.Grassy
  ) {
    return 1;
  }
  return 1 / GRASS_PELT_DEFENSE_MULTIPLIER;
}
