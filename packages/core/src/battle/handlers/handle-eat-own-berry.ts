import { BattleEventType } from "../../enums/battle-event-type";
import { FieldTerrain } from "../../enums/field-terrain";
import type { BattleEvent } from "../../types/battle-event";
import { eatBerry } from "../eat-berry";
import type { EffectContext } from "../effect-handler-registry";
import { effectiveHeldItem } from "../effective-held-item";
import { isOnFieldTerrain } from "../field-terrain-system";
import { consumeHeldItem } from "../held-item-transfer";

/** Garde-à-Joues (stuff-cheeks): the move's `requiresHeldBerry` gate vouches for the berry. */
export function handleEatOwnBerry(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const berry = effectiveHeldItem(context.state, caster, context.itemRegistry);
  if (berry?.isBerry !== true) {
    return [];
  }
  consumeHeldItem(caster, { isBerry: true });
  return [
    { type: BattleEventType.HeldItemConsumed, pokemonId: caster.id, itemId: berry.id },
    ...eatBerry(
      caster,
      berry,
      isOnFieldTerrain(context.state, caster, context.attackerTypes, FieldTerrain.Misty),
    ),
  ];
}
