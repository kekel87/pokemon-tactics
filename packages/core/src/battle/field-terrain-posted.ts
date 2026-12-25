import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { postFieldTerrain } from "./field-terrain-system";

/** What announces `zone`, just posted, whoever posted it: a move or a talent. */
export function fieldTerrainPosted(zone: ReturnType<typeof postFieldTerrain>): BattleEvent {
  return {
    type: BattleEventType.FieldTerrainPosted,
    casterId: zone.casterId,
    kind: zone.kind,
    anchor: { ...zone.anchor },
    tiles: zone.tiles.map((tile) => ({ ...tile })),
    durationTurns: zone.remainingTurns,
  };
}
