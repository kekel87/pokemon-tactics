import { isSiteStep, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";

/** Un rectangle de l'atlas ; une bande de `frames` images de même largeur quand `frames` > 1. */
export interface WorldMapAtlasRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly frames: number;
}

/**
 * Manifeste JSON de l'atlas d'une région, écrit par `scripts/pack-world-map.ts` (plan 253).
 * Calques : `water`, `land` (à la taille de la carte) ; sprites : `red`, `red-bike`, `surf`, `seagull`, `bird-<espèce>`,
 * `critter-<espèce>`, `tree-<essence>`, `cloud-<n>`, `town-<id>`, `place-<style>`.
 */
export interface WorldMapAtlas {
  /** Empreinte de l'image, mise dans son URL : les rectangles ne valent que pour cette image. */
  readonly imageHash: string;
  readonly sprites: Readonly<Record<string, WorldMapAtlasRect>>;
}

/** La clé d'atlas de l'icône d'un nœud : ville, lieu ou entrée d'un lieu traversé ; `null` pour une étape. */
export function siteIconKey(node: WorldMapNode): string | null {
  if (node.kind === WorldMapNodeKind.Town) {
    return `town-${node.id}`;
  }
  return node.kind === WorldMapNodeKind.Place || (isSiteStep(node) && node.entrance)
    ? `place-${node.style}`
    : null;
}
