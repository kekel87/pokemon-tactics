import { BattleEventType } from "../../../enums/battle-event-type";
import type { EffectKind } from "../../../enums/effect-kind";
import type { BattleEvent } from "../../../types/battle-event";
import type { Effect } from "../../../types/effect";
import type { EffectContext } from "../../effect-handler-registry";

/** Allègement (autotomize): cumulative, floored by `effectiveWeight`. */
export function handleReduceWeight(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.ReduceWeight }>;
  const caster = context.attacker;
  caster.weightReduction = (caster.weightReduction ?? 0) + effect.kilograms;
  return [{ type: BattleEventType.WeightReduced, pokemonId: caster.id }];
}
