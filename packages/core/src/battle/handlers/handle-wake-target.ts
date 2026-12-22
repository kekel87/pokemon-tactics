import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";
import { shouldSubstituteBlock } from "../substitute-system";
import { wakeUp } from "../wake-up";

/** Réveil Forcé (wake-up-slap): a target hit in its sleep wakes up, unless its Clone took the hit. */
export function handleWakeTarget(context: EffectContext): BattleEvent[] {
  if (context.attacker.currentHp <= 0 || context.shared.lastDamageDealt <= 0) {
    return [];
  }
  const events: BattleEvent[] = [];
  for (const target of context.targets) {
    if (target.currentHp > 0 && !shouldSubstituteBlock(context.attacker, target, context.move)) {
      events.push(...wakeUp(target));
    }
  }
  return events;
}
