import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";
import { isBindingStatus } from "../is-binding-status";

const BREAKABLE_STATUSES = [StatusType.Seeded, StatusType.Trapped];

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
  return BREAKABLE_STATUSES.filter((status) => shakenOff.some(({ type }) => type === status)).map(
    (status) => ({ type: BattleEventType.StatusRemoved, targetId: attacker.id, status }),
  );
}
