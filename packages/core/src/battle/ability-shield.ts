import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * Garde-Talent (ability-shield): the holder's ability can't be replaced, suppressed or ignored. Works
 * under Maladresse (canon) and, unlike the canon, inside a Zone Magique: the places that ask (Brise
 * Moule, ability changes) have no board at hand.
 */
export function holdsAbilityShield(pokemon: PokemonInstance): boolean {
  return pokemon.heldItemId === HeldItemId.AbilityShield;
}

/** The shield speaks up in place of the change it stopped. */
export function abilityShieldBlock(holder: PokemonInstance): BattleEvent[] {
  return [
    {
      type: BattleEventType.HeldItemActivated,
      pokemonId: holder.id,
      itemId: HeldItemId.AbilityShield,
      targetIds: [holder.id],
    },
  ];
}
