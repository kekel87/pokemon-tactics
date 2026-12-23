import type { StatName } from "../enums/stat-name";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveHeldItem } from "./effective-held-item";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { consumeHeldItem } from "./held-item-transfer";

/** Herbe Blanche: once everything that lowers `pokemon` has landed, its item may give it all back. */
export function restoreLoweredStats(
  state: BattleState,
  pokemon: PokemonInstance,
  itemRegistry: HeldItemHandlerRegistry | undefined,
): BattleEvent[] {
  const itemHandler = effectiveHeldItem(state, pokemon, itemRegistry);
  if (!itemHandler?.onStatLowered) {
    return [];
  }
  let lowest: { stat: StatName; stages: number } | undefined;
  for (const [stat, stages] of Object.entries(pokemon.statStages) as [StatName, number][]) {
    if (stages < (lowest?.stages ?? 0)) {
      lowest = { stat, stages };
    }
  }
  if (lowest === undefined) {
    return [];
  }
  const result = itemHandler.onStatLowered({ pokemon, ...lowest });
  if (result.consumeItem) {
    consumeHeldItem(pokemon, { isBerry: itemHandler.isBerry });
  }
  return result.events;
}
