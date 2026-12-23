import type { EffectContext } from "./effect-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";

/** Pare-Effet on every move, Gant de Boxe on punches: the contact of this move costs its user nothing. */
export function isContactNullified(
  context: Pick<EffectContext, "attacker" | "move" | "state" | "itemRegistry">,
): boolean {
  const item = effectiveHeldItem(context.state, context.attacker, context.itemRegistry);
  return (
    item?.protectsFromContactEffects === true ||
    item?.nullifiesContactForMove?.(context.move) === true
  );
}
