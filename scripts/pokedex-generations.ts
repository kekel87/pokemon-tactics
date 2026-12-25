/**
 * Consecutive Pokédex numbers sharing a file. A battle draws its species from every generation: one
 * file per generation made it download 5 MB for a single Pokémon.
 */
const NUMBERS_PER_FILE = 10;

/**
 * Key of the asset files (sprites, cries) holding a Pokédex number: `dex-<first number>`, so that
 * a family and its forms mostly share theirs.
 */
export function pokedexFileKey(pokedexNumber: number): string {
  const first = Math.floor((pokedexNumber - 1) / NUMBERS_PER_FILE) * NUMBERS_PER_FILE + 1;
  return `dex-${String(first).padStart(4, "0")}`;
}
