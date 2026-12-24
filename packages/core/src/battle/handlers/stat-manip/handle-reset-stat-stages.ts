import type { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import type { Effect } from "../../../types/effect";
import type { EffectContext } from "../../effect-handler-registry";
import { statManipBlockedBySubstitute } from "../../substitute-system";
import { resetStatStages } from "./reset-stat-stages";

/**
 * Buée Noire (area) / Bain de Smog (single target): reset the stat stages to 0.
 * - `area` set (Buée Noire): every living mon inside the Manhattan diamond centred on the caster is
 *   reset — allies, enemies and the caster itself — ignoring the Substitute (a terrain reset, not a
 *   targeted debuff, decision #596).
 * - `area` absent (Bain de Smog): the resolved target(s) still standing only, blocked by the target's Substitute
 *   (the reset does not traverse a Clone that survived the damage, decision #599).
 */
export function handleResetStatStages(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.ResetStatStages }>;
  const resetTargets =
    effect.area === undefined
      ? context.targets.filter(
          (target) =>
            target.currentHp > 0 && !statManipBlockedBySubstitute(context.attacker, target),
        )
      : context.pokemonInRadius(context.attacker.position, effect.area.radius);

  return resetStatStages(resetTargets);
}
