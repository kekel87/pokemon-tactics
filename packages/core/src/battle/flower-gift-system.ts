import { Category } from "../enums/category";
import { Weather } from "../enums/weather";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { ignoresBreakableAbilities } from "./ability-suppression";
import { effectiveAbilityId } from "./effective-ability";
import { activeHeldItemId } from "./field-global-system";
import { weatherUnder } from "./weather-system";

const FLOWER_GIFT_MULTIPLIER = 1.5;
const FLOWER_GIFT_RADIUS = 2;

/** True if `pokemon` is the holder of Don Floral, or one of its living allies within Manhattan r2. */
function isUnderFlowerGift(
  state: BattleState,
  pokemon: PokemonInstance,
  isIgnored: (holder: PokemonInstance) => boolean = () => false,
): boolean {
  for (const holder of state.pokemon.values()) {
    if (
      holder.playerId === pokemon.playerId &&
      holder.currentHp > 0 &&
      effectiveAbilityId(holder) === "flower-gift" &&
      !isIgnored(holder) &&
      // Same id: a forecast evaluates the holder from a tile it hasn't reached yet.
      (holder.id === pokemon.id ||
        manhattanDistance(holder.position, pokemon.position) <= FLOWER_GIFT_RADIUS)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Don Floral (flower-gift): under sun, the holder and its allies within Manhattan r2 deal ×1.5 with
 * physical moves (canon Attack ×1.5) and take ×1/1.5 from special moves (canon Sp. Def ×1.5). Applied
 * after the roll like Garde Amie, the damage calc having no `state`. Brise Moule ignores the cover.
 * `weather` is the effective one; a Parapluie Solide keeps the sun off whoever would gain from it,
 * holder or ally.
 */
export function flowerGiftMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  target: PokemonInstance,
  move: MoveDefinition,
  weather: Weather,
): number {
  const isInSun = (pokemon: PokemonInstance) =>
    weatherUnder(activeHeldItemId(state, pokemon), weather) === Weather.Sun;
  let multiplier = 1;
  if (
    move.category === Category.Physical &&
    isInSun(attacker) &&
    isUnderFlowerGift(state, attacker)
  ) {
    multiplier *= FLOWER_GIFT_MULTIPLIER;
  }
  if (
    move.category === Category.Special &&
    isInSun(target) &&
    isUnderFlowerGift(state, target, (holder) => ignoresBreakableAbilities(attacker, holder, move))
  ) {
    multiplier /= FLOWER_GIFT_MULTIPLIER;
  }
  return multiplier;
}
