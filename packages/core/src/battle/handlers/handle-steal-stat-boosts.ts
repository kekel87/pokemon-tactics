import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "../ability-handler-registry";
import { abilityScaledStages } from "../ability-scaled-stages";
import { applyStatStage } from "../apply-stat-stage";
import type { EffectContext } from "../effect-handler-registry";
import { forgetAuraStages } from "../forget-aura-stages";
import { TRANSFERABLE_STATS } from "./baton-pass-stats";

/** Clepto-Mânes (spectral-thief): takes the raised stages of the target, before it strikes. */
export function handleStealStatBoosts(context: EffectContext): BattleEvent[] {
  return context.targets.flatMap((target) =>
    stealStatBoosts(context.attacker, target, context.abilityRegistry),
  );
}

/** Corps Sain and Brume don't hold them back; Contestation and Simple bend what the thief gains. */
export function stealStatBoosts(
  thief: PokemonInstance,
  target: PokemonInstance,
  abilityRegistry: AbilityHandlerRegistry | undefined,
): BattleEvent[] {
  const raised = TRANSFERABLE_STATS.filter((stat) => target.statStages[stat] > 0);
  if (raised.length === 0) {
    return [];
  }
  return [
    { type: BattleEventType.StatBoostsStolen, casterId: thief.id, targetId: target.id },
    ...raised.flatMap((stat) => {
      const stages = target.statStages[stat];
      forgetAuraStages(target, stat);
      return [
        ...applyStatStage(target, stat, -stages).events,
        ...applyStatStage(thief, stat, abilityScaledStages(abilityRegistry, thief, thief, stages))
          .events,
      ];
    }),
  ];
}
