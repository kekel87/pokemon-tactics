import { BattleEventType } from "../enums/battle-event-type";
import { StatName } from "../enums/stat-name";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import { applyStatStage } from "./apply-stat-stage";
import { effectiveAbilityId } from "./effective-ability";

/**
 * Animacœur (soul-heart): each time another Pokémon on the field is knocked out, every living holder
 * gains one Sp. Atk stage. A KO can come from any handler, so this reads the action's events and
 * returns the boosts to append, once per KO.
 */
export function soulHeartBoosts(state: BattleState, events: readonly BattleEvent[]): BattleEvent[] {
  const boosts: BattleEvent[] = [];
  for (const event of events) {
    if (event.type !== BattleEventType.PokemonKo) {
      continue;
    }
    for (const holder of state.pokemon.values()) {
      if (
        holder.id === event.pokemonId ||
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
  }
  return boosts;
}
