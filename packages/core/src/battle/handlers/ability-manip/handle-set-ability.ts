import { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import { AbilityChangeReason } from "../../../types/battle-event";
import { holdsAbilityShield } from "../../ability-shield";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveAbilityId } from "../../effective-ability";
import { moveFailed } from "../../move-failed";
import { wakeUp } from "../../wake-up";
import { applyAbilityChange } from "./apply-ability-change";
import { isAbilityLocked } from "./is-ability-locked";

/**
 * Soucigraine (worry-seed): replace the target's ability with a fixed one (Insomnie / insomnia).
 * Also Rayon Simple (simple-beam). Fails if the target already effectively has that ability, or one
 * that can't be overwritten. Canon side effect: setting Insomnie wakes a sleeping target (Insomnie
 * forbids sleep).
 */
export function handleSetAbility(context: EffectContext): BattleEvent[] {
  const target = context.targets[0];
  if (!target || target.currentHp <= 0) {
    return moveFailed(context.attacker.id, context.move);
  }
  if (context.effect.kind !== EffectKind.SetAbility) {
    return moveFailed(context.attacker.id, context.move);
  }
  const newAbilityId = context.effect.abilityId;
  const currentAbilityId = effectiveAbilityId(target);
  if (
    currentAbilityId === newAbilityId ||
    isAbilityLocked(context.abilityRegistry, currentAbilityId)
  ) {
    return moveFailed(context.attacker.id, context.move);
  }

  const events = applyAbilityChange(target, newAbilityId, AbilityChangeReason.SetByMove);

  if (newAbilityId === "insomnia" && !holdsAbilityShield(target)) {
    events.push(...wakeUp(target));
  }

  return events;
}
