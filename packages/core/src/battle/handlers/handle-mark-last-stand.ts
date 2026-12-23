import type { BattleEvent } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";

/** Ultime Bastion (no-retreat): no event of its own, the boosts and the trap tell it. */
export function handleMarkLastStand(context: EffectContext): BattleEvent[] {
  context.attacker.hasMadeLastStand = true;
  return [];
}
