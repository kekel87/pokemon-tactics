import { BattleEventType } from "../../enums/battle-event-type";
import { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import { checkDefense } from "../defense-check";
import type { EffectContext } from "../effect-handler-registry";
import { moveFailed } from "../move-failed";
import { PRESENT_POWERS } from "../present-powers";
import { handleDamage } from "./handle-damage";
import { handleHealTarget } from "./handle-heal-target";

const PRESENT_HEAL_FRACTION = 0.25;

/** Cadeau (present). */
export function handlePresent(context: EffectContext): BattleEvent[] {
  const roll = context.random() * 100;
  const drawn = PRESENT_POWERS.find((entry) => roll < entry.below);
  if (drawn !== undefined) {
    return handleDamage({
      ...context,
      effect: { kind: EffectKind.Damage },
      move: { ...context.move, power: drawn.power },
    });
  }

  const events: BattleEvent[] = [];
  const open = context.targets.filter((target) => {
    const defense = checkDefense(context.attacker, target, context.move, 0, context.targetPosition);
    if (defense.blocked) {
      events.push(...defense.events);
    }
    if (defense.consumeDefense) {
      target.activeDefense = null;
    }
    return !defense.blocked;
  });
  events.push(
    ...handleHealTarget({
      ...context,
      targets: open,
      effect: { kind: EffectKind.HealTarget, percent: PRESENT_HEAL_FRACTION },
    }),
  );
  if (open.length > 0 && !events.some((event) => event.type === BattleEventType.HpRestored)) {
    events.push(...moveFailed(context.attacker.id, context.move));
  }
  return events;
}
