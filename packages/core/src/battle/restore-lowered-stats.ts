import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveHeldItem } from "./effective-held-item";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { consumeHeldItem } from "./held-item-transfer";

/** Herbe Blanche: gives back whatever `pokemon` is short of, wherever the drop came from. */
export function restoreLoweredStats(
  state: BattleState,
  pokemon: PokemonInstance,
  itemRegistry: HeldItemHandlerRegistry | undefined,
): BattleEvent[] {
  const itemHandler = effectiveHeldItem(state, pokemon, itemRegistry);
  const isLowered = Object.values(pokemon.statStages).some((stages) => stages < 0);
  if (!itemHandler?.onStatLowered || !isLowered) {
    return [];
  }
  const result = itemHandler.onStatLowered(pokemon);
  if (result.consumeItem) {
    consumeHeldItem(pokemon, { isBerry: itemHandler.isBerry });
  }
  return result.events;
}
