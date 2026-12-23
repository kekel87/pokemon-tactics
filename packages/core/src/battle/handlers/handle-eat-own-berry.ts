import type { BattleEvent } from "../../types/battle-event";
import { eatHeldBerry } from "../eat-held-berry";
import type { EffectContext } from "../effect-handler-registry";
import { effectiveHeldItem } from "../effective-held-item";

/** Garde-à-Joues (stuff-cheeks): the move's `requiresHeldBerry` gate vouches for the berry. */
export function handleEatOwnBerry(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const berry = effectiveHeldItem(context.state, caster, context.itemRegistry);
  return berry?.isBerry === true
    ? eatHeldBerry(context.state, caster, context.attackerTypes, berry)
    : [];
}
