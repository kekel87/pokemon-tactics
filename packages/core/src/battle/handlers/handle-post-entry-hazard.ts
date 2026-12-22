import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import { MoveFailedReason } from "../../enums/move-failed-reason";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { Position } from "../../types/position";
import type { EffectContext } from "../effect-handler-registry";
import { postEntryHazard, sinksInLiquid } from "../entry-hazard-system";
import { isOffensiveMove } from "../pressure";

/**
 * Place an entry-hazard trap on the move's TARGET tile (≠ field-terrain, which posts on the caster).
 * Re-casting the same kind on the same tile stacks a layer (capped). Team-agnostic — affects anyone
 * who later ENTERS the tile. Does NOT damage an occupant standing there. Emits EntryHazardPosted
 * (no-op at layer cap → no event). Fails on a liquid tile when the trap doesn't float. An attack
 * (Vagues à Lames) lays it where it hits each mon, its user still standing; there it sinks unsaid,
 * the blow itself having landed.
 */
export function handlePostEntryHazard(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.PostEntryHazard }>;
  const isAttack = isOffensiveMove(context.move);
  const sinksOn = (tile: Position) => sinksInLiquid(context.state, effect.hazardKind, tile);
  if (!isAttack && sinksOn(context.targetPosition)) {
    return [
      {
        type: BattleEventType.MoveFailed,
        attackerId: context.attacker.id,
        moveId: context.move.id,
        reason: MoveFailedReason.HazardSank,
      },
    ];
  }
  if (isAttack && context.attacker.currentHp <= 0) {
    return [];
  }
  const tiles = isAttack
    ? context.targets.map(
        (target) => context.shared.tilesAtImpact?.get(target.id) ?? target.position,
      )
    : [context.targetPosition];
  return tiles.flatMap((tile) => {
    const cell = sinksOn(tile) ? null : postEntryHazard(context.state, effect.hazardKind, tile);
    return cell === null
      ? []
      : [
          {
            type: BattleEventType.EntryHazardPosted,
            kind: cell.kind,
            tile: { ...cell.tile },
            layers: cell.layers,
          },
        ];
  });
}
