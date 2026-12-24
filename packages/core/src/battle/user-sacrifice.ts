import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { MoveDefinition } from "../types/move-definition";

/** True when the effects of a move wounded somebody else than its user, or the Clone before them. */
export function hasStruckSomeone(userId: string, effectEvents: readonly BattleEvent[]): boolean {
  return effectEvents.some(
    (event) =>
      event.type === BattleEventType.DamageDealt &&
      event.targetId !== userId &&
      event.recoil !== true &&
      (event.effectiveness ?? 0) > 0,
  );
}

/**
 * Whether the move takes its user down, once its effects are known:
 *  - Explosion (Destruction, Explo-Brume): always, unless Moiteur stifles it;
 *  - Souvenir, Vœu Soin: always, unless Abri or the like stops them;
 *  - Tout ou Rien: only when it struck somebody.
 */
export function sacrificesItsUser(
  move: MoveDefinition,
  userId: string,
  effectEvents: readonly BattleEvent[],
  isStifled: boolean,
): boolean {
  const isShielded = effectEvents.some(
    (event) => event.type === BattleEventType.DefenseTriggered && event.blocked,
  );
  return (
    (move.isExplosion === true && !isStifled) ||
    (move.selfKo === true && !isShielded) ||
    (move.selfKoOnConnect === true && hasStruckSomeone(userId, effectEvents))
  );
}
