import { BattleEventType } from "../../enums/battle-event-type";
import type { BattleEvent } from "../../types/battle-event";
import { AuraDissipatedReason } from "../../types/battle-event";
import { swapAuras } from "../aura-system";
import type { EffectContext } from "../effect-handler-registry";
import { moveFailed } from "../move-failed";
import { turnTailwindAround } from "../tailwind-system";

/**
 * Change-Côté (court-change): the user and its target trade their screens and veils, and Vent Arrière
 * blows the other way. Fails when there is nothing to trade nor any wind.
 */
export function handleSwapAuras(context: EffectContext): BattleEvent[] {
  const { attacker, state } = context;
  const [target] = context.targets;
  if (target === undefined) {
    return [];
  }
  const traded = swapAuras(state, attacker.id, target.id);
  const events: BattleEvent[] = traded.map(({ aura, formerCasterId }) => ({
    type: BattleEventType.AuraDissipated,
    casterId: formerCasterId,
    kind: aura.kind,
    reason: AuraDissipatedReason.Swapped,
  }));
  for (const { aura } of traded) {
    events.push({
      type: BattleEventType.AuraPosted,
      casterId: aura.casterPokemonId,
      kind: aura.kind,
      durationRounds: aura.remainingRounds,
    });
  }
  const wind = turnTailwindAround(state);
  if (wind !== undefined) {
    events.push({
      type: BattleEventType.TailwindSet,
      casterId: attacker.id,
      direction: wind.direction,
      turns: wind.remainingTurns,
    });
  }
  return events.length > 0 ? events : moveFailed(attacker.id, context.move);
}
