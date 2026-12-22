import type { BattleEvent } from "../../../types/battle-event";
import { TypeChangeReason } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveMoveIds } from "../../effective-move-ids";
import { moveFailed } from "../../move-failed";
import { applyTypeOverride } from "./apply-type-override";

/**
 * Conversion: the caster takes the type of its first move (`moveIds[0]`), canon Gen 4+. Fails if that
 * move (or its type) is unknown, or if the caster already has that type.
 */
export function handleConvertSelfType(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const firstMoveId = effectiveMoveIds(caster)[0];
  const newType = firstMoveId ? context.moveTypeOf(firstMoveId) : undefined;
  if (newType === undefined || context.attackerTypes.includes(newType)) {
    return moveFailed(caster.id, context.move);
  }
  return applyTypeOverride(caster, [newType], TypeChangeReason.Conversion);
}
