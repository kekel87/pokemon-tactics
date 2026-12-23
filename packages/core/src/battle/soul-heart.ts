import { BattleEventType } from "../enums/battle-event-type";
import { StatName } from "../enums/stat-name";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import { applyStatStage } from "./apply-stat-stage";
import { effectiveAbilityId } from "./effective-ability";

/**
 * Animacœur (soul-heart): when `faintedId` is knocked out, every other living holder on the field
 * gains one Sp. Atk stage.
 */
export function soulHeartBoosts(state: BattleState, faintedId: string): BattleEvent[] {
  const boosts: BattleEvent[] = [];
  for (const holder of state.pokemon.values()) {
    if (
      holder.id === faintedId ||
      holder.currentHp <= 0 ||
      effectiveAbilityId(holder) !== "soul-heart"
    ) {
      continue;
    }
    const raised = applyStatStage(holder, StatName.SpAttack, 1);
    if (raised.actualChange === 0) {
      continue;
    }
    boosts.push(
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: holder.id,
        abilityId: "soul-heart",
        targetIds: [holder.id],
      },
      ...raised.events,
    );
  }
  return boosts;
}
