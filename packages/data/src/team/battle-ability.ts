import type { HeldItemId } from "@pokemon-tactic/core";
import { resolveHeldItemForm } from "../playable/held-item-forms";
import { getLegalAbilities } from "./learnset-resolver";

/**
 * The ability a Pokémon fights with. The team chooses among its species' abilities: a form imposed by
 * the held item that lacks the chosen one brings its own (Giratina's Pression gives way to Lévitation
 * under the Griseous Orb).
 */
export function getBattleAbility(
  pokemonId: string,
  heldItemId: HeldItemId | undefined,
  chosenAbilityId: string,
): string {
  const formId = resolveHeldItemForm(pokemonId, heldItemId);
  const formAbilities = getLegalAbilities(formId);
  return formId === pokemonId || formAbilities.includes(chosenAbilityId)
    ? chosenAbilityId
    : (formAbilities[0] ?? chosenAbilityId);
}
