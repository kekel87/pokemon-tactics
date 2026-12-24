import { BattleEventType } from "../../../enums/battle-event-type";
import { StatusType } from "../../../enums/status-type";
import type { BattleEvent } from "../../../types/battle-event";
import { ProtectionReason } from "../../../types/battle-event";
import { isProtectedFromStatus } from "../../aura-system";
import type { EffectContext } from "../../effect-handler-registry";
import { canReceiveSleep } from "../../sleep-eligibility";
import { shouldSubstituteBlock } from "../../substitute-system";
import { flowerVeilBlock } from "../../veil-system";

/**
 * Bâillement (yawn, plan 154): make the target drowsy. It keeps one normal action next turn, then
 * falls asleep at the end of that turn (the `drowsy-tick-handler` converts `drowsyTurns` → Asleep).
 * Fails if the target is already drowsy, already carries a status, or can't be put to sleep;
 * a Clone or Rune Protect stops it.
 */
export function handleYawn(context: EffectContext): BattleEvent[] {
  const caster = context.attacker;
  const target = context.targets[0];

  if (target === undefined) {
    return [{ type: BattleEventType.MoveFailed, attackerId: caster.id, moveId: context.move.id }];
  }

  const blocked = (reason: ProtectionReason, protectingCasterId?: string): BattleEvent[] => [
    {
      type: BattleEventType.StatusBlocked,
      pokemonId: target.id,
      status: StatusType.Asleep,
      reason,
      ...(protectingCasterId === undefined ? {} : { protectingCasterId }),
    },
  ];
  if (shouldSubstituteBlock(caster, target, context.move)) {
    return blocked(ProtectionReason.Substitute);
  }
  const safeguard = isProtectedFromStatus(context.state, caster, target, StatusType.Asleep);
  if (safeguard.protected) {
    return blocked(ProtectionReason.Safeguard, safeguard.casterId);
  }

  const targetTypes = context.targetTypesMap.get(target.id) ?? [];
  if (
    target.drowsyTurns !== undefined ||
    !canReceiveSleep(context.state, target, targetTypes, context.abilityRegistry)
  ) {
    return [{ type: BattleEventType.MoveFailed, attackerId: caster.id, moveId: context.move.id }];
  }

  const flowerVeil = flowerVeilBlock(
    { state: context.state, target, targetTypes, source: caster, move: context.move },
    StatusType.Asleep,
  );
  if (flowerVeil !== undefined) {
    return flowerVeil;
  }

  target.drowsyTurns = 1;
  return [{ type: BattleEventType.Drowsy, targetId: target.id }];
}
