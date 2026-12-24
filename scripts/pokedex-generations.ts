/** Last Pokédex number of each generation, in order (generation n ends at index n - 1). */
const GENERATION_LAST_NUMBERS = [151, 251, 386, 493, 649, 721, 809, 905, 1025];

/** Key of the per-generation asset files (sprites, cries) holding a Pokédex number: `gen-<n>`. */
export function generationFileKey(pokedexNumber: number): string {
  const index = GENERATION_LAST_NUMBERS.findIndex((last) => pokedexNumber <= last);
  if (index < 0) {
    throw new Error(`Pokédex number ${pokedexNumber} is past the last known generation`);
  }
  return `gen-${index + 1}`;
}
