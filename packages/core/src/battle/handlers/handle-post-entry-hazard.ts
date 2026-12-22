import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import { MoveFailedReason } from "../../enums/move-failed-reason";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { EffectContext } from "../effect-handler-registry";
import { postEntryHazard, sinksInLiquid } from "../entry-hazard-system";

/**
 * Place an entry-hazard trap on the move's TARGET tile (≠ field-terrain, which posts on the caster).
 * Re-casting the same kind on the same tile stacks a layer (capped). Team-agnostic — affects anyone
 * who later ENTERS the tile. Does NOT damage an occupant standing there. Emits EntryHazardPosted
 * (no-op at layer cap → no event). Fails on a liquid tile when the trap doesn't float.
 */
export function handlePostEntryHazard(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.PostEntryHazard }>;
  if (sinksInLiquid(context.state, effect.hazardKind, context.targetPosition)) {
    return [
      {
        type: BattleEventType.MoveFailed,
        attackerId: context.attacker.id,
        moveId: context.move.id,
        reason: MoveFailedReason.HazardSank,
      },
    ];
  }
  const cell = postEntryHazard(context.state, effect.hazardKind, context.targetPosition);
  if (!cell) {
    return [];
  }
  return [
    {
      type: BattleEventType.EntryHazardPosted,
      kind: cell.kind,
      tile: { ...cell.tile },
      layers: cell.layers,
    },
  ];
}
