import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { SubstituteFailedReason } from "../../types/battle-event";
import type { EffectContext } from "../effect-handler-registry";
import { moveFailed } from "../move-failed";
import { computeSubstituteHp, hasSubstitute } from "../substitute-system";

/**
 * Queulonage (shed-tail): the official move leaves a Clone to the mon that switches in; here an ally
 * gets it, worth a quarter of the user's HP. Nothing is paid when it fails.
 */
export function handleGiveSubstitute(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const ally = context.targets[0];
  if (ally === undefined) {
    return moveFailed(caster.id, context.move);
  }
  if (hasSubstitute(ally)) {
    return [
      {
        type: BattleEventType.SubstituteFailed,
        pokemonId: ally.id,
        reason: SubstituteFailedReason.AlreadyActive,
      },
    ];
  }
  const cost = Math.ceil(caster.maxHp / 2);
  if (caster.currentHp <= cost) {
    return [
      {
        type: BattleEventType.SubstituteFailed,
        pokemonId: caster.id,
        reason: SubstituteFailedReason.InsufficientHp,
      },
    ];
  }

  caster.currentHp -= cost;
  ally.substituteHp = computeSubstituteHp(caster.maxHp);
  return [
    {
      type: BattleEventType.DamageDealt,
      targetId: caster.id,
      amount: cost,
      effectiveness: 1,
      recoil: true,
      isPaid: true,
    },
    {
      type: BattleEventType.SubstitutePosted,
      pokemonId: ally.id,
      hp: ally.substituteHp,
      hpLost: 0,
    },
  ];
}
