import type { BattleEvent } from "../../../types/battle-event";
import { AbilityChangeReason } from "../../../types/battle-event";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveAbilityId } from "../../effective-ability";
import { moveFailed } from "../../move-failed";
import { applyAbilityChange } from "./apply-ability-change";
import { isAbilityLocked } from "./is-ability-locked";

/**
 * Ten-Danse (entrainment). Refusing to hand over Absentéisme departs from the official rule: with no
 * switching out, the target would lose every other turn until it faints.
 */
export function handleImposeAbility(context: EffectContext): BattleEvent[] {
  const target = context.targets[0];
  const given = effectiveAbilityId(context.attacker);
  const current = target === undefined ? undefined : effectiveAbilityId(target);
  if (
    target === undefined ||
    given === undefined ||
    given === current ||
    isAbilityLocked(context.abilityRegistry, given) ||
    isAbilityLocked(context.abilityRegistry, current)
  ) {
    return moveFailed(context.attacker.id, context.move);
  }
  return applyAbilityChange(target, given, AbilityChangeReason.Entrainment);
}
