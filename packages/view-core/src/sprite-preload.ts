import { getAtlasBlobUrl, getAtlasJson, hasSprite, loadSprites } from "./sprite-bundle.js";

/**
 * Warm a battle's sprites before combat starts (plans 135, 267): downloads the sprite files of the
 * combatants' generations not in memory yet, then pre-mints each combatant's atlas blob URL so the
 * per-billboard `load()` resolves synchronously instead of slicing on first frame. Combined with
 * the renderer hiding a billboard until its atlas binds, this removes the white-plane FOUC when
 * sprites are placed. A form shares its species' file, so the battle forms come in with it.
 * Engine-agnostic (no renderer dependency).
 */
export async function preloadCombatSprites(pokemonIds: readonly string[]): Promise<void> {
  const ids = [...new Set(pokemonIds)].filter(hasSprite);
  await loadSprites(ids);
  for (const id of ids) {
    getAtlasBlobUrl(id);
    getAtlasJson(id);
  }
}
