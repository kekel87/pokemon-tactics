import { HeldItemId } from "../enums/held-item-id";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { isHeldItemSuppressed } from "./field-global-system";

const FLOAT_STONE_WEIGHT_MOD = 0.5;
const LIGHT_METAL_WEIGHT_MOD = 0.5;

/**
 * The body weight (kg) a mon has right now: the Morphing/Imposteur copy (`transformState.weight`,
 * plan 157) when transformed, otherwise its species `weight`, halved by the Light Metal ability
 * (`light-metal`), then halved again by Pierrallégée (`float-stone`). Drives weight-based move power
 * (Grosse Puissance / Fracasser). Ability and item are read by id (no registry on this path). Pass `state` during real resolution so a holder standing
 * in a Zone Magique (magic-room) loses the halving; omit it in tooltip previews (no zone context).
 */
export function effectiveWeight(pokemon: PokemonInstance, state?: BattleState): number {
  const species = pokemon.transformState?.weight ?? pokemon.weight;
  const base =
    effectiveAbilityId(pokemon) === "light-metal" ? species * LIGHT_METAL_WEIGHT_MOD : species;
  const floatStoneActive =
    pokemon.heldItemId === HeldItemId.FloatStone &&
    !(state && isHeldItemSuppressed(state, pokemon));
  if (floatStoneActive) {
    return base * FLOAT_STONE_WEIGHT_MOD;
  }
  return base;
}
