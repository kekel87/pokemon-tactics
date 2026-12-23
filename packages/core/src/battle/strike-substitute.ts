import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { EffectContext } from "./effect-handler-registry";
import { applySubstituteAbsorption, shouldSubstituteBlock } from "./substitute-system";

/** The Clone of `target` takes `damage`, whether it survives or not. */
export function strikeSubstitute(
  context: EffectContext,
  target: PokemonInstance,
  damage: number,
  effectiveness: number,
): { absorbed: number; events: BattleEvent[] } {
  const { absorbed, broken } = applySubstituteAbsorption(target, damage);
  context.shared.lastDamageDealt += absorbed;
  const events: BattleEvent[] = [
    {
      type: BattleEventType.DamageDealt,
      targetId: target.id,
      amount: absorbed,
      effectiveness,
      absorbedBySubstitute: absorbed,
    },
  ];
  if (absorbed > 0) {
    events.push({
      type: BattleEventType.SubstituteDamaged,
      pokemonId: target.id,
      damage: absorbed,
      remaining: target.substituteHp ?? 0,
    });
  }
  if (broken) {
    events.push({
      type: BattleEventType.SubstituteBroken,
      pokemonId: target.id,
      breakerId: context.attacker.id,
      breakerMoveId: context.move.id,
    });
  }
  return { absorbed, events };
}

/** For the moves that write HP themselves (Croc Fatal, Effort, Tout ou Rien): null without a Clone in the way. */
export function strikeSubstituteInstead(
  context: EffectContext,
  target: PokemonInstance,
  damage: number,
  effectiveness = 1,
): BattleEvent[] | null {
  return shouldSubstituteBlock(context.attacker, target, context.move)
    ? strikeSubstitute(context, target, damage, effectiveness).events
    : null;
}
