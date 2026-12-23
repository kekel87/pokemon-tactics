import { BattleEventType } from "../../../enums/battle-event-type";
import { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import { TypeChangeReason } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { moveFailed } from "../../move-failed";
import { shouldSubstituteBlock } from "../../substitute-system";

/**
 * Halloween (trick-or-treat), Maléfice Sylvain (forests-curse): one more type for the target, in place
 * of the one the other move gave. Fails on a target that has the type already, or behind its Clone.
 */
export function handleAddType(context: EffectContext): BattleEvent[] {
  const { attacker, effect, move } = context;
  const target = context.targets[0];
  if (target === undefined || effect.kind !== EffectKind.AddType) {
    return moveFailed(attacker.id, move);
  }
  const types = context.targetTypesMap.get(target.id) ?? [];
  if (types.includes(effect.addedType) || shouldSubstituteBlock(attacker, target, move)) {
    return moveFailed(attacker.id, move);
  }
  const kept = types.filter((type) => type !== target.addedType);
  target.addedType = effect.addedType;
  return [
    {
      type: BattleEventType.TypeChanged,
      pokemonId: target.id,
      newTypes: [...kept, effect.addedType],
      reason: TypeChangeReason.Added,
    },
  ];
}
