import { HeldItemId } from "../enums/held-item-id";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { MOLD_BREAKER_ABILITY_ID } from "./ability-suppression";
import { effectiveAbilityId } from "./effective-ability";
import { isHeldItemSuppressed } from "./field-global-system";

const FLOAT_STONE_WEIGHT_MOD = 0.5;
const LIGHT_METAL_WEIGHT_MOD = 0.5;
/** Allègement (autotomize) never goes below 0.1 kg. */
const MINIMUM_WEIGHT = 0.1;
const HEAVY_METAL_WEIGHT_MOD = 2;

/**
 * What Morphing copies: the weight (kg) before ability and item, the Morphing/Imposteur copy
 * (`transformState.weight`, plan 157) when transformed, lightened by Allègement.
 */
export function bodyWeight(pokemon: PokemonInstance): number {
  return Math.max(
    MINIMUM_WEIGHT,
    (pokemon.transformState?.weight ?? pokemon.weight) - (pokemon.weightReduction ?? 0),
  );
}

/**
 * The weight (kg) a mon has right now: its `bodyWeight`, halved by the Light Metal ability
 * (`light-metal`) or doubled by Heavy Metal (`heavy-metal`), then halved again by Pierrallégée (`float-stone`). Drives weight-based move power
 * (Grosse Puissance / Fracasser). Ability and item are read by id (no registry on this path). Pass `state` during real resolution so a holder standing
 * in a Zone Magique (magic-room) loses the halving; omit it in tooltip previews (no zone context).
 * Pass `attacker` when weighing its target: Brise Moule (mold-breaker) ignores both abilities.
 */
export function effectiveWeight(
  pokemon: PokemonInstance,
  state?: BattleState,
  attacker?: PokemonInstance,
): number {
  const body = bodyWeight(pokemon);
  const abilityIgnored =
    attacker !== undefined && effectiveAbilityId(attacker) === MOLD_BREAKER_ABILITY_ID;
  const abilityId = abilityIgnored ? undefined : effectiveAbilityId(pokemon);
  const base =
    abilityId === "light-metal"
      ? body * LIGHT_METAL_WEIGHT_MOD
      : abilityId === "heavy-metal"
        ? body * HEAVY_METAL_WEIGHT_MOD
        : body;
  const floatStoneActive =
    pokemon.heldItemId === HeldItemId.FloatStone &&
    !(state && isHeldItemSuppressed(state, pokemon));
  if (floatStoneActive) {
    return base * FLOAT_STONE_WEIGHT_MOD;
  }
  return base;
}
