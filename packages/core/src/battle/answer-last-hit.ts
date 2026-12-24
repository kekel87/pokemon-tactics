import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { resolveDefensiveAbility } from "./ability-suppression";
import type { EffectContext } from "./effect-handler-registry";
import { silencesAfterEffects } from "./pays-life-orb";

/** Courroupace, Folle Furie: the talent that answers the whole move, not each of its hits. */
export function answerLastHit(
  context: EffectContext,
  target: PokemonInstance,
  hpLost: number,
): BattleEvent[] {
  const ability = resolveDefensiveAbility(
    context.abilityRegistry,
    target,
    context.attacker,
    context.move,
  );
  const isSilenced =
    ability?.isSilencedBySheerForce === true &&
    silencesAfterEffects(context.attacker, context.move);
  return isSilenced || hpLost <= 0 || target.currentHp <= 0
    ? []
    : (ability?.onAfterLastHit?.({ self: target, hpLost }) ?? []);
}
