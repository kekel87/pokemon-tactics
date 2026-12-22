import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { MoveDefinition } from "../types/move-definition";

/** A move that does nothing this cast. */
export function moveFailed(attackerId: string, move: MoveDefinition): BattleEvent[] {
  return [{ type: BattleEventType.MoveFailed, attackerId, moveId: move.id }];
}
