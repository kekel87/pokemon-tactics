import { PokemonType } from "../enums/pokemon-type";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { repeatedProduct } from "../utils/repeated-product";
import { countLivingAlliesWithin } from "./ally-search";
import { effectiveAbilityId } from "./effective-ability";

const POWER_SPOT_MULTIPLIER = 1.3;
const POWER_SPOT_RADIUS = 1;
const STEELY_SPIRIT_MULTIPLIER = 1.5;
const STEELY_SPIRIT_RADIUS = 2;

/**
 * Damage boosts given by an ally's ability, one per holder, applied after the roll like Batterie:
 * - Cercle d'Énergie (power-spot): an adjacent ally (Manhattan r1) boosts every move ×1.3, never
 *   the holder's own;
 * - Boost Acier (steely-spirit): the holder and its allies within r2 deal Steel moves ×1.5.
 */
export function allyMoveBoostMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
): number {
  const powerSpots = countLivingAlliesWithin(
    state,
    attacker,
    POWER_SPOT_RADIUS,
    (id) => id === "power-spot",
  );
  const powerSpotBoost = repeatedProduct(POWER_SPOT_MULTIPLIER, powerSpots);
  if (move.type !== PokemonType.Steel) {
    return powerSpotBoost;
  }
  const steelySpirits =
    countLivingAlliesWithin(state, attacker, STEELY_SPIRIT_RADIUS, (id) => id === "steely-spirit") +
    (effectiveAbilityId(attacker) === "steely-spirit" ? 1 : 0);
  return powerSpotBoost * repeatedProduct(STEELY_SPIRIT_MULTIPLIER, steelySpirits);
}
