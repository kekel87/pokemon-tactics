import { PokemonType } from "@pokemon-tactic/core";

const FORECAST_SPRITES: Partial<Record<PokemonType, string>> = {
  [PokemonType.Fire]: "castform-sunny",
  [PokemonType.Water]: "castform-rainy",
  [PokemonType.Ice]: "castform-snowy",
};

/**
 * Météo (forecast): the sprite of Morphéo's weather form for its current types, the base form
 * otherwise. Only the art changes; stats stay the base form's (plan 257).
 */
export function forecastSpriteId(types: readonly PokemonType[]): string {
  const first = types[0];
  return (first !== undefined && FORECAST_SPRITES[first]) || "castform";
}
