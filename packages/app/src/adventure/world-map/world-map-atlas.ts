import { isSiteStep, type WorldMapNode, WorldMapNodeKind } from "@pokemon-tactic/core";

/** Un rectangle de l'atlas ; une bande de `frames` images de même largeur quand `frames` > 1. */
export interface WorldMapAtlasRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly frames: number;
  /** Pixels de carte par pixel d'un calque de terrain ; absent, 1. */
  readonly scale?: number;
}

/**
 * Manifeste JSON de l'atlas d'une région, ou des quatre du Japon, écrit par `scripts/pack-world-map.ts` (plan 253).
 * Calques : `water`, `land` (à la taille de la carte divisée par leur `scale`) ; sprites : `red`, `red-bike`, `surf`, `seagull`, `bird-<espèce>`,
 * `critter-<espèce>`, `tree-<essence>`, `cloud-<n>`, `town-<id>`, `place-<style>`.
 */
export interface WorldMapAtlas {
  /** Empreinte de l'image, mise dans son URL : les rectangles ne valent que pour cette image. */
  readonly imageHash: string;
  readonly sprites: Readonly<Record<string, WorldMapAtlasRect>>;
}

/** L'id d'un nœud dans la carte de sa région, sans le préfixe d'une région voisine (`japan-map.ts`). */
export function localId(id: string): string {
  return id.slice(id.indexOf(":") + 1);
}

/** La clé d'atlas de l'icône d'un nœud : ville, lieu ou entrée d'un lieu traversé ; `null` pour une étape. */
export function siteIconKey(node: WorldMapNode): string | null {
  if (node.kind === WorldMapNodeKind.Town) {
    return `town-${localId(node.id)}`;
  }
  return node.kind === WorldMapNodeKind.Place || (isSiteStep(node) && node.entrance)
    ? `place-${node.style}`
    : null;
}
