import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { effectiveHeldItem } from "./effective-held-item";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";

/** Prolifération, the only ten-hit move: Dé Pipé trades its accuracy rolls for a draw of 4 to 10 hits. */
const LOADED_DICE_HITS_OF_TEN = { min: 4, max: 10 };

export interface MultiHitLuck {
  /** Multi-Coups (skill-link) or Dé Pipé: the most hits, none of which rolls its own accuracy. */
  readonly landsEveryHit: boolean;
  readonly hasLoadedDice: boolean;
}

export function multiHitLuck(
  state: BattleState,
  attacker: PokemonInstance,
  abilityRegistry: AbilityHandlerRegistry | undefined,
  itemRegistry: HeldItemHandlerRegistry | undefined,
): MultiHitLuck {
  const hasLoadedDice =
    effectiveHeldItem(state, attacker, itemRegistry)?.maximizesMultiHit === true;
  return {
    landsEveryHit: hasLoadedDice || abilityRegistry?.getForPokemon(attacker)?.id === "skill-link",
    hasLoadedDice,
  };
}

/** The draw Dé Pipé makes of a fixed number of hits, if it changes it. */
export function loadedDiceDraw(
  hits: number,
  luck: MultiHitLuck,
): { min: number; max: number } | undefined {
  return luck.hasLoadedDice && hits === LOADED_DICE_HITS_OF_TEN.max
    ? LOADED_DICE_HITS_OF_TEN
    : undefined;
}
