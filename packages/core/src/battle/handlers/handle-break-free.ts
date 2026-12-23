import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";
import { isBindingStatus } from "../is-binding-status";
import { trapReleaseEvents } from "../trap-kind";

/**
 * Tour Rapide, Toupie Éclat: a user still standing shakes off Vampigraine and the traps that hurt
 * (Étreinte). Regard Noir and the like keep their hold.
 */
export function handleBreakFree({ attacker }: EffectContext): BattleEvent[] {
  if (attacker.currentHp <= 0) {
    return [];
  }
  const shakenOff = attacker.volatileStatuses.filter(isBindingStatus);
  attacker.volatileStatuses = attacker.volatileStatuses.filter(
    (status) => !isBindingStatus(status),
  );
  const events: BattleEvent[] = [];
  if (shakenOff.some(({ type }) => type === StatusType.Seeded)) {
    events.push({
      type: BattleEventType.StatusRemoved,
      targetId: attacker.id,
      status: StatusType.Seeded,
    });
  }
  if (shakenOff.some(({ type }) => type === StatusType.Trapped)) {
    events.push(...trapReleaseEvents(attacker));
  }
  return events;
}
