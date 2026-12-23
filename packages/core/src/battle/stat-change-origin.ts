import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent, StatChangeOrigin } from "../types/battle-event";

/** `event`, telling where its stages come from when it is a stat change. */
export function withStatOrigin(event: BattleEvent, origin: StatChangeOrigin): BattleEvent {
  return event.type === BattleEventType.StatChanged ? { ...event, origin } : event;
}
