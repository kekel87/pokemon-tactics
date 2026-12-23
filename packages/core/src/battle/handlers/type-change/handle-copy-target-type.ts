import { PokemonType } from "../../../enums/pokemon-type";
import type { BattleEvent } from "../../../types/battle-event";
import { TypeChangeReason } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { moveFailed } from "../../move-failed";
import { applyTypeOverride } from "./apply-type-override";

/**
 * Copie-Type (reflect-type): the caster copies the target's effective types (including any override
 * the target itself carries), and the type Halloween or Maléfice Sylvain added to it. Fails if the target is typeless.
 */
export function handleCopyTargetType(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target) {
    return [];
  }
  const targetTypes = context.targetTypesMap.get(target.id) ?? [];
  if (targetTypes.length === 0) {
    return moveFailed(caster.id, context.move);
  }
  const { addedType } = target;
  const ownTypes = targetTypes.filter((type) => type !== addedType);
  const events = applyTypeOverride(
    caster,
    ownTypes.length > 0 ? ownTypes : [PokemonType.Normal],
    TypeChangeReason.ReflectType,
  );
  caster.addedType = addedType;
  return events;
}
