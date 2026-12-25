import type { EffectKind } from "../enums/effect-kind";
import type { BattleState } from "../types/battle-state";
import type { Effect } from "../types/effect";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { getFieldTerrainAt } from "./field-terrain-system";

/** Share of its max HP that `target` gets back from `user`. */
export function healTargetShare(
  state: BattleState,
  user: PokemonInstance,
  target: PokemonInstance,
  effect: Extract<Effect, { kind: typeof EffectKind.HealTarget }>,
): number {
  const { percent, percentOnFieldTerrain, percentWithAbility } = effect;
  if (
    percentWithAbility !== undefined &&
    effectiveAbilityId(user) === percentWithAbility.abilityId
  ) {
    return percentWithAbility.percent;
  }
  if (
    percentOnFieldTerrain !== undefined &&
    getFieldTerrainAt(state, target.position) === percentOnFieldTerrain.terrain
  ) {
    return percentOnFieldTerrain.percent;
  }
  return percent;
}
