import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";

/**
 * Ventouse (suction-cups, plan 256): canon blocks forced switch-outs. With no bench, the grid's
 * forced switch-outs are knockback, phazing back to spawn and the Carton Rouge eject, so the holder
 * resists all three when an enemy causes them. Breakable: Brise Moule on the source ignores it.
 * Returns the AbilityActivated event to emit when the displacement is resisted, or null.
 */
export function resistsForcedDisplacement(
  registry: AbilityHandlerRegistry | undefined,
  displaced: PokemonInstance,
  source: PokemonInstance,
  move?: MoveDefinition,
): BattleEvent | null {
  if (displaced.playerId === source.playerId) {
    return null;
  }
  const ability = resolveDefensiveAbility(registry, displaced, source, move);
  if (ability?.resistsForcedDisplacement !== true) {
    return null;
  }
  return {
    type: BattleEventType.AbilityActivated,
    pokemonId: displaced.id,
    abilityId: ability.id,
    targetIds: [displaced.id],
  };
}
