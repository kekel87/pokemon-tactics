import type { EffectContext } from "./effect-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";

/** Longue Portée (long-reach), Pare-Effet, Gant de Boxe: the contact of this move costs its user nothing. */
export function isContactNullified(
  context: Pick<EffectContext, "attacker" | "move" | "state" | "abilityRegistry" | "itemRegistry">,
): boolean {
  const item = effectiveHeldItem(context.state, context.attacker, context.itemRegistry);
  return (
    // Longue Portée (long-reach): the holder strikes from afar, no contact reaction either.
    context.abilityRegistry?.getForPokemon(context.attacker)?.movesAvoidContact === true ||
    item?.protectsFromContactEffects === true ||
    item?.nullifiesContactForMove?.(context.move) === true
  );
}
