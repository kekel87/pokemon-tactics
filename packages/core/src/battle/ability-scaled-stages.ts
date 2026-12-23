import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { resolveDefensiveAbility } from "./ability-suppression";

/**
 * The stages a stat change really applies: inverted by Contestation (contrary), doubled by Simple.
 * Brise Moule on `source` ignores both when the change comes from someone else (the abilities are
 * breakable); the holder's own moves always go through them.
 */
export function abilityScaledStages(
  registry: AbilityHandlerRegistry | undefined,
  pokemon: PokemonInstance,
  source: PokemonInstance,
  stages: number,
  move?: MoveDefinition,
): number {
  const ability =
    pokemon.id === source.id
      ? registry?.getForPokemon(pokemon)
      : resolveDefensiveAbility(registry, pokemon, source, move);
  const scaled = ability?.doublesStatChanges === true ? stages * 2 : stages;
  return ability?.invertsStatChanges === true ? -scaled : scaled;
}
