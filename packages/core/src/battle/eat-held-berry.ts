import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import type { PokemonType } from "../enums/pokemon-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { HeldItemHandler } from "../types/held-item-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { eatBerry } from "./eat-berry";
import { isOnFieldTerrain } from "./field-terrain-system";
import { consumeHeldItem } from "./held-item-transfer";

/** Garde-à-Joues, Thérémonie: `eater` swallows the berry it holds, needed or not. */
export function eatHeldBerry(
  state: BattleState,
  eater: PokemonInstance,
  types: PokemonType[],
  berry: HeldItemHandler,
): BattleEvent[] {
  consumeHeldItem(eater, { isBerry: true });
  return [
    {
      type: BattleEventType.HeldItemConsumed,
      pokemonId: eater.id,
      itemId: berry.id,
      eatenById: eater.id,
    },
    ...eatBerry(eater, berry, isOnFieldTerrain(state, eater, types, FieldTerrain.Misty)),
  ];
}
