import type { BattleEvent } from "../../../types/battle-event";
import { AbilityChangeReason } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveAbilityId } from "../../effective-ability";
import { moveFailed } from "../../move-failed";
import { applyAbilityChange } from "./apply-ability-change";
import { isAbilityUntransferable } from "./is-ability-untransferable";

/**
 * Imitation (role-play): the caster copies the target's effective ability. Fails if the target has no
 * effective ability (suppressed / none), if the caster already effectively has it (no-op), or if either
 * ability can't be moved.
 */
export function handleCopyAbility(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target || target.currentHp <= 0) {
    return moveFailed(caster.id, context.move);
  }
  const targetAbility = effectiveAbilityId(target);
  const casterAbility = effectiveAbilityId(caster);
  if (
    targetAbility === undefined ||
    casterAbility === targetAbility ||
    isAbilityUntransferable(context.abilityRegistry, targetAbility) ||
    (casterAbility !== undefined &&
      context.abilityRegistry?.get(casterAbility)?.unsuppressable === true)
  ) {
    return moveFailed(caster.id, context.move);
  }
  return applyAbilityChange(caster, targetAbility, AbilityChangeReason.RolePlay);
}
