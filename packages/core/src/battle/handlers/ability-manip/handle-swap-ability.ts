import type { BattleEvent } from "../../../types/battle-event";
import { AbilityChangeReason } from "../../../types/battle-event";
import { abilityShieldBlock, holdsAbilityShield } from "../../ability-shield";
import type { EffectContext } from "../../effect-handler-registry";
import { carriedAbilityId } from "../../effective-ability";
import { moveFailed } from "../../move-failed";
import { applyAbilityChange } from "./apply-ability-change";
import { isAbilityUntransferable } from "./is-ability-untransferable";

/**
 * Échange (skill-swap): swap the abilities of the caster and the target, even muted by Gaz Inhibiteur. A
 * side under Suc Digestif carries "no ability", which propagates through the swap (the receiver becomes suppressed). Fails
 * if BOTH sides have no ability, if the two abilities are already equal, or if one
 * of them can't be moved.
 */
export function handleSwapAbility(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];
  if (!target || target.currentHp <= 0) {
    return moveFailed(caster.id, context.move);
  }
  const casterAbility = carriedAbilityId(caster);
  const targetAbility = carriedAbilityId(target);
  if (casterAbility === undefined && targetAbility === undefined) {
    return moveFailed(caster.id, context.move);
  }
  if (
    casterAbility === targetAbility ||
    isAbilityUntransferable(context.abilityRegistry, casterAbility) ||
    isAbilityUntransferable(context.abilityRegistry, targetAbility)
  ) {
    return moveFailed(caster.id, context.move);
  }
  const shielded = [caster, target].find(holdsAbilityShield);
  if (shielded !== undefined) {
    return abilityShieldBlock(shielded);
  }
  return [
    ...applyAbilityChange(caster, targetAbility, AbilityChangeReason.SkillSwap),
    ...applyAbilityChange(target, casterAbility, AbilityChangeReason.SkillSwap),
  ];
}
