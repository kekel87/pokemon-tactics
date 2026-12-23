import { BattleEventType } from "../../enums/battle-event-type";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { EffectContext } from "../effect-handler-registry";
import { effectiveHeldItem } from "../effective-held-item";
import { shouldSubstituteBlock } from "../substitute-system";
import { isHeldForGood } from "../trap-kind";

/**
 * Croque Fort (jaw-lock): the user and the target it bit hold each other while side by side. Both or
 * neither: a Ghost, or one already held for good, frees the two. Carapace Mue only frees its holder.
 */
export function handleMutualTrap(context: EffectContext): BattleEvent[] {
  const { attacker, move, state } = context;
  const [target] = context.targets;
  if (
    target === undefined ||
    target.currentHp <= 0 ||
    attacker.currentHp <= 0 ||
    shouldSubstituteBlock(attacker, target, move) ||
    context.attackerTypes.includes(PokemonType.Ghost) ||
    (context.targetTypesMap.get(target.id) ?? []).includes(PokemonType.Ghost) ||
    isHeldForGood(attacker) ||
    isHeldForGood(target)
  ) {
    return [];
  }
  const pair: [PokemonInstance, PokemonInstance][] = [
    [target, attacker],
    [attacker, target],
  ];
  return pair.flatMap(([held, holder]): BattleEvent[] => {
    if (effectiveHeldItem(state, held, context.itemRegistry)?.immuneToTrapping === true) {
      return [];
    }
    held.volatileStatuses.push({
      type: StatusType.Trapped,
      remainingTurns: -1,
      sourceId: holder.id,
    });
    return [{ type: BattleEventType.StatusApplied, targetId: held.id, status: StatusType.Trapped }];
  });
}
