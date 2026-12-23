import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { restoreHp } from "./restore-hp";

const CHEEK_POUCH_HEAL_FRACTION = 1 / 3;

/**
 * Picore / Piqûre report the victim's berry as consumed, then the thief eating it: only the eater
 * counts.
 */
export function isBerryEatenByAnother(events: readonly BattleEvent[], index: number): boolean {
  const event = events[index];
  const next = events[index + 1];
  return (
    event?.type === BattleEventType.HeldItemConsumed &&
    next?.type === BattleEventType.BerryEaten &&
    next.itemId === event.itemId
  );
}

/**
 * Bajoues (cheek-pouch): each berry the holder eats also heals 1/3 of its max HP, on the spot. Berries
 * are eaten from many handlers, so this reads the events of the step just resolved (its own berry
 * consumed, or one fed or thrown to it) and returns the heals to append, once per berry. `mons` are
 * those the step played with, copies included.
 */
export function cheekPouchHeals(
  mons: readonly PokemonInstance[],
  events: readonly BattleEvent[],
  itemRegistry: HeldItemHandlerRegistry | null | undefined,
): BattleEvent[] {
  const heals: BattleEvent[] = [];
  for (const [index, event] of events.entries()) {
    const eaterId =
      event.type === BattleEventType.BerryEaten
        ? event.eaterId
        : event.type === BattleEventType.HeldItemConsumed &&
            !isBerryEatenByAnother(events, index) &&
            itemRegistry?.get(event.itemId)?.isBerry === true
          ? event.pokemonId
          : undefined;
    const eater = eaterId === undefined ? undefined : mons.find((mon) => mon.id === eaterId);
    if (
      eater === undefined ||
      eater.currentHp <= 0 ||
      effectiveAbilityId(eater) !== "cheek-pouch"
    ) {
      continue;
    }
    const healing = restoreHp(eater, eater.maxHp * CHEEK_POUCH_HEAL_FRACTION);
    if (healing.length === 0) {
      continue;
    }
    heals.push(
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: eater.id,
        abilityId: "cheek-pouch",
        targetIds: [eater.id],
      },
      ...healing,
    );
  }
  return heals;
}
