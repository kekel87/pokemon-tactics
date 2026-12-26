import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { effectiveHeldItem } from "./effective-held-item";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";

/** Grosse Racine: draining moves, Vampigraine, Racines, Anneau Hydro and Vole-Force give back more. */
export function boostDrainedHp(
  state: BattleState,
  pokemon: PokemonInstance,
  itemRegistry: HeldItemHandlerRegistry | null | undefined,
  amount: number,
): number {
  const multiplier = effectiveHeldItem(state, pokemon, itemRegistry)?.onDrainHealModify?.() ?? 1;
  return multiplier === 1 ? amount : Math.floor(amount * multiplier);
}
