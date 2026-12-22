import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveAbilityId } from "./effective-ability";
import { activeHeldItemId } from "./field-global-system";

/**
 * Nœud Destin (destiny-knot): when its holder has just been infatuated by `source`, the source is
 * infatuated by the holder in turn (not consumed). Call right after the volatile lands on `holder`.
 */
export function tryDestinyKnot(
  state: BattleState,
  holder: PokemonInstance,
  source: PokemonInstance,
): BattleEvent[] {
  if (
    activeHeldItemId(state, holder) !== HeldItemId.DestinyKnot ||
    source.currentHp <= 0 ||
    // Benêt (oblivious) can't be infatuated.
    effectiveAbilityId(source) === "oblivious" ||
    source.volatileStatuses.some((volatile) => volatile.type === StatusType.Infatuated)
  ) {
    return [];
  }
  source.volatileStatuses.push({
    type: StatusType.Infatuated,
    remainingTurns: -1,
    sourceId: holder.id,
  });
  return [
    {
      type: BattleEventType.HeldItemActivated,
      pokemonId: holder.id,
      itemId: HeldItemId.DestinyKnot,
      targetIds: [source.id],
    },
    { type: BattleEventType.StatusApplied, targetId: source.id, status: StatusType.Infatuated },
  ];
}
