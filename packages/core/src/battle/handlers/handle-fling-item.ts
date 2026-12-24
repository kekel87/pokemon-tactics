import { BattleEventType } from "../../enums/battle-event-type";
import { EffectKind } from "../../enums/effect-kind";
import { FieldTerrain } from "../../enums/field-terrain";
import type { BattleEvent } from "../../types/battle-event";
import { eatBerry } from "../eat-berry";
import type { EffectContext } from "../effect-handler-registry";
import { effectiveHeldItem } from "../effective-held-item";
import { isOnFieldTerrain } from "../field-terrain-system";
import { isHeldItemLocked } from "../held-item-lock";
import { removeHeldItem } from "../held-item-transfer";
import { handleStatus } from "./handle-status";

/**
 * Throw the user's held item at the target (Dégommage). Damage was already dealt by the preceding
 * Damage effect (power = the item's fling power via dynamic power). Here the item's fling secondary
 * lands — a thrown berry is eaten by the target, an orb inflicts its status, etc. — then the user's
 * item is spent (removed, not recyclable). The move is gated to a flingable item at use time.
 */
export function handleFlingItem(context: EffectContext): BattleEvent[] {
  const events: BattleEvent[] = [];
  const item = effectiveHeldItem(context.state, context.attacker, context.itemRegistry);
  // Defensive: the move is gated to a flingable item by getLegalActions + submitAction, so this is
  // unreachable in normal play — it only guards a hand-built action.
  if (
    item?.flingPower === undefined ||
    isHeldItemLocked(context.attacker.heldItemId, context.attacker)
  ) {
    return [{ type: BattleEventType.ItemMoveFailed, pokemonId: context.attacker.id }];
  }
  for (const target of context.targets) {
    if (target.currentHp <= 0) {
      continue;
    }
    if (item.isBerry === true) {
      const types = context.targetTypesMap.get(target.id) ?? [];
      const isOnMistyTerrain = isOnFieldTerrain(context.state, target, types, FieldTerrain.Misty);
      const { consumedItemId } = target;
      events.push(...eatBerry(target, item, isOnMistyTerrain));
      // The berry stays its thrower's: nothing for the target to recycle.
      target.consumedItemId = consumedItemId;
    } else if (item.flingStatus !== undefined) {
      events.push(
        ...handleStatus({
          ...context,
          targets: [target],
          effect: { kind: EffectKind.Status, status: item.flingStatus, chance: 100 },
        }),
      );
    }
  }
  const itemId = removeHeldItem(context.attacker);
  if (itemId !== undefined) {
    events.push({ type: BattleEventType.ItemFlung, pokemonId: context.attacker.id, itemId });
  }
  return events;
}
