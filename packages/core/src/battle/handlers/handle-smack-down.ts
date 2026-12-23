import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { SemiInvulnerableState } from "../../types/semi-invulnerable-state";
import type { EffectContext } from "../effect-handler-registry";
import { isAirborneAt } from "../effective-flying";

/**
 * Anti-Air (smack-down), Myria-Flèches: brings every wounded target that floats down for good
 * (`smackedDown`, read by `isEffectivelyGrounded`), breaking off Vol and Rebond on the way. A target
 * already on the ground, or behind its Clone, is left alone.
 */
export function handleSmackDown(context: EffectContext): BattleEvent[] {
  const events: BattleEvent[] = [];
  for (const target of context.targets) {
    if (target.currentHp <= 0 || context.shared.woundedPokemonIds?.has(target.id) !== true) {
      continue;
    }
    const isInFlight = target.semiInvulnerableState === SemiInvulnerableState.Flying;
    const types = context.targetTypesMap.get(target.id) ?? [];
    if (!isInFlight && !isAirborneAt(context.state, target, types)) {
      continue;
    }
    target.smackedDown = true;
    if (isInFlight) {
      // The whole charge goes, or the mon would stay locked into it with nowhere to go.
      target.semiInvulnerableState = undefined;
      target.chargingMove = undefined;
      target.lockedMoveId = undefined;
    }
    events.push({ type: BattleEventType.SmackedDown, targetId: target.id });
  }
  return events;
}
