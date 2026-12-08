import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import { effectiveAbilityId } from "./effective-ability";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";

const CHEEK_POUCH_HEAL_FRACTION = 1 / 3;

/**
 * Bajoues (cheek-pouch): each berry the holder eats also heals 1/3 of its max HP. Berries are eaten
 * from many handlers, so this reads the action's events (its own berry consumed, or one fed or thrown
 * to it) and returns the heals to append, once per berry.
 */
export function cheekPouchHeals(
  state: BattleState,
  events: readonly BattleEvent[],
  itemRegistry: HeldItemHandlerRegistry | null | undefined,
): BattleEvent[] {
  const heals: BattleEvent[] = [];
  for (const [index, event] of events.entries()) {
    const next = events[index + 1];
    // Picore / Piqûre report the victim's berry as consumed, then the thief eating it: only the
    // eater counts.
    const eatenByAnother =
      event.type === BattleEventType.HeldItemConsumed &&
      next?.type === BattleEventType.BerryEaten &&
      next.itemId === event.itemId;
    const eaterId =
      event.type === BattleEventType.BerryEaten
        ? event.eaterId
        : event.type === BattleEventType.HeldItemConsumed &&
            !eatenByAnother &&
            itemRegistry?.get(event.itemId)?.isBerry === true
          ? event.pokemonId
          : undefined;
    const eater = eaterId === undefined ? undefined : state.pokemon.get(eaterId);
    if (
      eater === undefined ||
      eater.currentHp <= 0 ||
      effectiveAbilityId(eater) !== "cheek-pouch"
    ) {
      continue;
    }
    const amount = Math.min(
      Math.floor(eater.maxHp * CHEEK_POUCH_HEAL_FRACTION),
      eater.maxHp - eater.currentHp,
    );
    if (amount <= 0) {
      continue;
    }
    eater.currentHp += amount;
    heals.push(
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: eater.id,
        abilityId: "cheek-pouch",
        targetIds: [eater.id],
      },
      { type: BattleEventType.HpRestored, pokemonId: eater.id, amount },
    );
  }
  return heals;
}
