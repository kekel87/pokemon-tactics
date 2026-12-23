import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";

/** Lilliput (minimize): no event of its own, the Evasion rise tells it. */
export function handleMarkMinimize(context: EffectContext): BattleEvent[] {
  context.attacker.usedMinimize = true;
  return [];
}
