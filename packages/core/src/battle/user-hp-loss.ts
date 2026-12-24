import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import type { BattleEvent } from "../types/battle-event";

/**
 * HP the user of a move gave for it, read from what its effects did: price, recoil, Clone, Orbe Vie.
 * What a foe answers (Casque Brut, Peau Dure) is no cost of the move.
 */
export function hpPaidByUser(userId: string, effectEvents: readonly BattleEvent[]): number {
  let paid = 0;
  let isLifeOrbNext = false;
  for (const event of effectEvents) {
    switch (event.type) {
      case BattleEventType.HeldItemActivated:
        isLifeOrbNext = event.pokemonId === userId && event.itemId === HeldItemId.LifeOrb;
        break;
      case BattleEventType.DamageDealt:
        if (event.targetId === userId && (event.recoil === true || isLifeOrbNext)) {
          paid += event.amount;
          isLifeOrbNext = false;
        }
        break;
      case BattleEventType.BellyDrumUsed:
      case BattleEventType.SubstitutePosted:
        paid += event.pokemonId === userId ? event.hpLost : 0;
        break;
      case BattleEventType.Cursed:
        paid += event.casterId === userId ? event.hpLost : 0;
        break;
    }
  }
  return paid;
}
