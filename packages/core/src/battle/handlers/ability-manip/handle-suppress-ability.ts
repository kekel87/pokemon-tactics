import { Category } from "../../../enums/category";
import { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import { AbilityChangeReason } from "../../../types/battle-event";
import type { PokemonInstance } from "../../../types/pokemon-instance";
import type { EffectContext } from "../../effect-handler-registry";
import { effectiveAbilityId } from "../../effective-ability";
import { happenedSinceLastAction } from "../../happened-since-last-action";
import { moveFailed } from "../../move-failed";
import { applyAbilityChange } from "./apply-ability-change";

/**
 * Suc Digestif (gastro-acid): suppresses the target's ability for the rest of the battle; fails
 * without one to suppress. Sanction Suprême (core-enforcer) does it to each target its blow reaches,
 * even through a Clone, if it has acted since the user's last action.
 */
export function handleSuppressAbility(context: EffectContext): BattleEvent[] {
  const events = context.targets.flatMap((target) => suppressAbility(context, target));
  const isBlow = context.move.category !== Category.Status;
  return events.length === 0 && !isBlow ? moveFailed(context.attacker.id, context.move) : events;
}

function suppressAbility(context: EffectContext, target: PokemonInstance): BattleEvent[] {
  const { attacker, effect, abilityRegistry } = context;
  const current = effectiveAbilityId(target);
  if (
    target.currentHp <= 0 ||
    current === undefined ||
    abilityRegistry?.get(current)?.unsuppressable === true ||
    (effect.kind === EffectKind.SuppressAbility &&
      effect.ifTargetActed === true &&
      !happenedSinceLastAction(target.lastActedAtAction, attacker.lastActedAtAction))
  ) {
    return [];
  }
  return applyAbilityChange(target, undefined, AbilityChangeReason.GastroAcid);
}
