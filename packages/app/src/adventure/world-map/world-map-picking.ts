import type { WorldMapNode } from "@pokemon-tactic/core";
import { WORLD_MAP_PICK_RADIUS_PX, WORLD_MAP_SIGHTING_CLEARANCE } from "./constants";
import { siteIconKey } from "./world-map-atlas";

/** Gauche, haut, droite, bas, en pixels de canvas. */
export type Box = readonly [number, number, number, number];

export const overlaps = (first: Box, second: Box): boolean =>
  first[0] < second[2] && first[2] > second[0] && first[1] < second[3] && first[3] > second[1];

/** Ce qui se vise pour un nœud : son icône, son nom, ou le sauvage qui s'y tient. */
export interface HitBox {
  readonly id: string;
  readonly box: Box;
}

/** Le nœud de la boîte sous ce point, le premier plan (la dernière dessinée) d'abord. */
export function boxAt(boxes: readonly HitBox[], x: number, y: number): string | null {
  return (
    [...boxes].reverse().find(({ box }) => x >= box[0] && x < box[2] && y >= box[1] && y < box[3])
      ?.id ?? null
  );
}

/** L'étape, la ville ou le lieu le plus proche de ce point de carte, dans son rayon de saisie. */
function nearestNode(
  nodes: readonly WorldMapNode[],
  x: number,
  y: number,
  zoom: number,
): string | null {
  let best: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const node of nodes) {
    const radius = WORLD_MAP_PICK_RADIUS_PX[node.kind] / zoom;
    const distance = Math.hypot(node.x - x, node.y - y);
    if (distance < radius && distance < bestDistance) {
      best = node.id;
      bestDistance = distance;
    }
  }
  return best;
}

export interface PickOptions {
  readonly nodes: readonly WorldMapNode[];
  /** Le point visé, en pixels de canvas (les boîtes) et en pixels de carte (les nœuds). */
  readonly canvas: { readonly x: number; readonly y: number };
  readonly map: { readonly x: number; readonly y: number };
  readonly zoom: number;
  /** Icônes et noms dessinés. */
  readonly sites: readonly HitBox[];
  /** Sauvages visibles. */
  readonly sightings: readonly HitBox[];
}

/**
 * Le nœud visé : une icône ou un nom, sinon le rond le plus proche, sinon le sauvage qui se tient là. Un sauvage
 * qui déborde sur l'étape voisine ne prend donc jamais le clic de celle-ci.
 */
export function pickNode({
  nodes,
  canvas,
  map,
  zoom,
  sites,
  sightings,
}: PickOptions): string | null {
  return (
    boxAt(sites, canvas.x, canvas.y) ??
    nearestNode(nodes, map.x, map.y, zoom) ??
    boxAt(sightings, canvas.x, canvas.y)
  );
}

/** Ce que couvrirait un sauvage de ce côté du nœud (`1` à droite) ; une icône compte double d'un rond. */
function clutter(node: WorldMapNode, nodes: readonly WorldMapNode[], side: 1 | -1): number {
  let total = 0;
  for (const other of nodes) {
    const across = (other.x - node.x) * side;
    const down = other.y - node.y;
    if (
      across > 0 &&
      across < WORLD_MAP_SIGHTING_CLEARANCE.side &&
      down > -WORLD_MAP_SIGHTING_CLEARANCE.above &&
      down < WORLD_MAP_SIGHTING_CLEARANCE.below
    ) {
      total += siteIconKey(other) === null ? 1 : 2;
    }
  }
  return total;
}

/** Le sauvage visible de ce nœud se tient à droite du rond, sauf si la gauche est plus dégagée. */
export function sightingOnLeft(node: WorldMapNode, nodes: readonly WorldMapNode[]): boolean {
  return clutter(node, nodes, -1) < clutter(node, nodes, 1);
}
