import { BattleEventType } from "../../../enums/battle-event-type";
import type { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import type { Effect } from "../../../types/effect";
import { abilityScaledStages } from "../../ability-scaled-stages";
import { applyStatStage } from "../../apply-stat-stage";
import type { EffectContext } from "../../effect-handler-registry";

const MAX_STAGE = 6;

/**
 * Cognobidon (belly-drum, plan 154), Dracacophonie (clangorous-soul), Décharnement (fillet-away): the
 * caster pays `hpCostFraction` of its max HP to raise its stats. Fails if the cost would down it, or if
 * no stat can move any more.
 */
export function handleBellyDrum(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.BellyDrum }>;
  const caster = context.attacker;
  const cost = Math.max(1, Math.floor(caster.maxHp * effect.hpCostFraction));
  // Contestation sends them down instead.
  const stages = abilityScaledStages(context.abilityRegistry, caster, caster, effect.stages);
  const limit = Math.sign(stages) * MAX_STAGE;

  if (caster.currentHp <= cost || effect.stats.every((stat) => caster.statStages[stat] === limit)) {
    return [{ type: BattleEventType.MoveFailed, attackerId: caster.id, moveId: context.move.id }];
  }

  caster.currentHp -= cost;
  return [
    {
      type: BattleEventType.BellyDrumUsed,
      pokemonId: caster.id,
      hpLost: cost,
      stats: effect.stats,
    },
    ...effect.stats.flatMap((stat) => applyStatStage(caster, stat, stages).events),
  ];
}
