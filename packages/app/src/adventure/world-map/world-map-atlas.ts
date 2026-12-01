/** Un rectangle de `world-map.png` ; une bande de `frames` images de même largeur quand `frames` > 1. */
export interface WorldMapAtlasRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly frames: number;
}

/**
 * Manifeste `world-map.json` de l'atlas `world-map.png`, écrit par `scripts/pack-world-map.ts` (plan 253).
 * Calques : `water`, `land` (à la taille de la carte) ; sprites : `red`, `surf`, `seagull`, `bird-<espèce>`,
 * `critter-<espèce>`, `tree-<essence>`, `cloud-<n>`, `town-<id>`, `place-<style>`.
 */
export interface WorldMapAtlas {
  readonly sprites: Readonly<Record<string, WorldMapAtlasRect>>;
}
