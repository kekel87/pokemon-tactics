import { BattleEventType } from "../enums/battle-event-type";
import type { HeldItemId } from "../enums/held-item-id";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { eatBerry } from "./eat-berry";
import { effectiveAbilityId } from "./effective-ability";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { isHeldItemLocked } from "./held-item-lock";
import { stealHeldItem } from "./held-item-transfer";

const SYMBIOSIS_RADIUS = 2;

/**
 * What the items just used up in `events` set off: Ramassage may pick them up, Ruminant keeps its
 * berry in mind, Symbiose hands its own item over. An item thrown by Dégommage was used; one stolen or
 * knocked off was not.
 */
export function spentItemReactions(
  state: BattleState,
  events: readonly BattleEvent[],
  itemRegistry: HeldItemHandlerRegistry | null,
): BattleEvent[] {
  return events.flatMap((event) => {
    const isUsed =
      event.type === BattleEventType.HeldItemConsumed || event.type === BattleEventType.ItemFlung;
    if (!isUsed) {
      return [];
    }
    const eaterId = "eatenById" in event ? event.eatenById : undefined;
    if (eaterId !== undefined && eaterId !== event.pokemonId) {
      return [];
    }
    const spender = state.pokemon.get(event.pokemonId);
    if (spender === undefined || spender.currentHp <= 0) {
      return [];
    }
    const item = itemRegistry?.get(event.itemId);
    // The registry is keyed by HeldItemId.
    spender.justSpentItemId =
      item?.leavesNothing === true ? undefined : (event.itemId as HeldItemId);
    if (
      event.type === BattleEventType.HeldItemConsumed &&
      event.isUneaten !== true &&
      effectiveAbilityId(spender) === "cud-chew" &&
      item?.isBerry === true &&
      item.onEaten
    ) {
      spender.chewedBerry = { itemId: event.itemId, eatenAtAction: state.actionCounter ?? 0 };
    }
    return handOver(state, spender);
  });
}

function handOver(state: BattleState, receiver: PokemonInstance): BattleEvent[] {
  if (receiver.heldItemId !== undefined) {
    return [];
  }
  const giver = [...state.pokemon.values()].find(
    (mon) =>
      mon.id !== receiver.id &&
      mon.playerId === receiver.playerId &&
      mon.currentHp > 0 &&
      effectiveAbilityId(mon) === "symbiosis" &&
      mon.heldItemId !== undefined &&
      !isHeldItemLocked(mon.heldItemId, mon, receiver) &&
      manhattanDistance(mon.position, receiver.position) <= SYMBIOSIS_RADIUS,
  );
  const itemId = giver && stealHeldItem(receiver, giver);
  return giver === undefined || itemId === undefined
    ? []
    : [
        {
          type: BattleEventType.AbilityActivated,
          pokemonId: giver.id,
          abilityId: "symbiosis",
          targetIds: [receiver.id],
        },
        { type: BattleEventType.ItemPassedOn, fromId: giver.id, toId: receiver.id, itemId },
      ];
}

/** Ruminant (cud-chew): the berry of its last turn is eaten a second time as this one ends. */
export function chewAgain(
  state: BattleState,
  eater: PokemonInstance,
  itemRegistry: HeldItemHandlerRegistry | null,
  isOnMistyTerrain: boolean,
): BattleEvent[] {
  const { chewedBerry, consumedItemId } = eater;
  if (chewedBerry === undefined || chewedBerry.eatenAtAction === state.actionCounter) {
    return [];
  }
  eater.chewedBerry = undefined;
  const berry = itemRegistry?.get(chewedBerry.itemId);
  if (berry === undefined || eater.currentHp <= 0 || effectiveAbilityId(eater) !== "cud-chew") {
    return [];
  }
  const events = eatBerry(eater, berry, isOnMistyTerrain);
  // Eaten from memory: nothing new for Recyclage.
  eater.consumedItemId = consumedItemId;
  return [
    {
      type: BattleEventType.AbilityActivated,
      pokemonId: eater.id,
      abilityId: "cud-chew",
      targetIds: [eater.id],
    },
    ...events,
  ];
}
