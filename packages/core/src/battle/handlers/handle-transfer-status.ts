import { BattleEventType } from "../../enums/battle-event-type";
import { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";
import { moveFailed } from "../move-failed";
import { isMajorStatus } from "../stat-modifier";
import { handleStatus } from "./handle-status";

/**
 * Échange Psy (psycho-shift): the target goes through every usual status gate, and the user is cured
 * only if the status took hold. Otherwise an immune target would be a free cure.
 */
export function handleTransferStatus(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  const status = caster.statusEffects.find((entry) => isMajorStatus(entry.type))?.type;
  if (
    target === undefined ||
    status === undefined ||
    target.statusEffects.some((entry) => isMajorStatus(entry.type))
  ) {
    return moveFailed(caster.id, context.move);
  }

  const events = handleStatus({
    ...context,
    targets: [target],
    effect: { kind: EffectKind.Status, status, chance: 100 },
  });
  const tookHold = events.some(
    (event) => event.type === BattleEventType.StatusApplied && event.targetId === target.id,
  );
  if (tookHold) {
    caster.statusEffects = caster.statusEffects.filter((entry) => entry.type !== status);
    caster.toxicCounter = 0;
    events.push({ type: BattleEventType.StatusRemoved, targetId: caster.id, status });
  }
  return events;
}
