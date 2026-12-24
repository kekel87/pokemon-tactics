import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import { FieldTerrain } from "../enums/field-terrain";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { eatBerry } from "./eat-berry";
import type { EffectContext } from "./effect-handler-registry";
import { isOnFieldTerrain } from "./field-terrain-system";
import { guardTargetItemManip } from "./handlers/item-manip-guard";
import { removeHeldItem } from "./held-item-transfer";

/**
 * Picore / Piqûre: the user eats the berry of the target it has just hit, before the target can use
 * it to heal or retaliate (Showdown order), even when the hit knocks it out. Blocked by Glu while the
 * target stands.
 */
export function eatBerryFromHit(context: EffectContext, target: PokemonInstance): BattleEvent[] {
  if (
    context.attacker.currentHp <= 0 ||
    !context.move.effects.some((effect) => effect.kind === EffectKind.EatTargetBerry)
  ) {
    return [];
  }
  if (target.currentHp > 0) {
    const guard = guardTargetItemManip(context.attacker, target, context.abilityRegistry);
    if (guard.kind !== "ok") {
      return guard.kind === "blocked" ? [guard.event] : [];
    }
  }
  const berry = context.itemRegistry?.getForPokemon(target);
  if (berry?.isBerry !== true) {
    return [];
  }
  removeHeldItem(target);
  return [
    {
      type: BattleEventType.HeldItemConsumed,
      pokemonId: target.id,
      itemId: berry.id,
      eatenById: context.attacker.id,
    },
    ...eatBerry(
      context.attacker,
      berry,
      isOnFieldTerrain(context.state, context.attacker, context.attackerTypes, FieldTerrain.Misty),
    ),
  ];
}
