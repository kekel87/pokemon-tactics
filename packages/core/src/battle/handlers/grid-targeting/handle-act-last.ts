import { BattleEventType } from "../../../enums/battle-event-type";
import type { BattleEvent } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { happenedSinceLastAction } from "../../happened-since-last-action";
import { moveFailed } from "../../move-failed";

/**
 * À la Queue (quash): flags the target with `pendingCtDemotion`, applied by the scheduler at the next
 * `advanceTurn`. Fails on a target that hasn't played since its last À la Queue, whoever cast it.
 */
export function handleActLast(context: EffectContext): BattleEvent[] {
  const target = context.targets[0];
  if (
    target === undefined ||
    happenedSinceLastAction(target.quashedAtAction, target.lastActedAtAction)
  ) {
    return moveFailed(context.attacker.id, context.move);
  }
  target.pendingCtDemotion = true;
  target.quashedAtAction = context.state.actionCounter ?? 0;
  return [
    {
      type: BattleEventType.DemotedToActLast,
      casterId: context.attacker.id,
      targetId: target.id,
    },
  ];
}
