import { BattleEventType } from "../enums/battle-event-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * Switch `pokemon` to the visual form `formId` (`undefined` = back to its definition's look) and emit
 * `FormChanged` for the renderer. No event when the form is already the wanted one.
 */
export function setVisualForm(pokemon: PokemonInstance, formId: string | undefined): BattleEvent[] {
  if (pokemon.formId === formId) {
    return [];
  }
  pokemon.formId = formId;
  return [
    {
      type: BattleEventType.FormChanged,
      pokemonId: pokemon.id,
      formId: formId ?? pokemon.definitionId,
    },
  ];
}
