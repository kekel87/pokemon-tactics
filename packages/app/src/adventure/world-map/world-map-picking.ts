import type { WorldMapNode } from "@pokemon-tactic/core";
import {
  WORLD_MAP_PICK_HEART_PX,
  WORLD_MAP_PICK_RADIUS_PX,
  WORLD_MAP_SIGHTING_CLEARANCE,
} from "./constants";
import { siteIconKey } from "./world-map-atlas";

/** Gauche, haut, droite, bas, en pixels de canvas. */
export type Box = readonly [number, number, number, number];

export const overlaps = (first: Box, second: Box): boolean =>
  first[0] < second[2] && first[2] > second[0] && first[1] < second[3] && first[3] > second[1];

/** Ce qui se vise pour un nœud : son icône, son nom, ou le sauvage qui s'y tient. */
export interface HitBox {
  readonly id: string;
  readonly box: Box;
  /** Un nom : il cache le rond qu'il couvre, donc il garde le clic. */
  readonly isName?: boolean;
}

/** La même boîte, étendue autour de son centre jusqu'à `side` de côté au moins. */
export function widenBox({ id, box: [left, top, right, bottom] }: HitBox, side: number): HitBox {
  const across = Math.max(0, side - (right - left)) / 2;
  const down = Math.max(0, side - (bottom - top)) / 2;
  return { id, box: [left - across, top - down, right + across, bottom + down] };
}

/** La boîte sous ce point, le premier plan (la dernière dessinée) d'abord. */
function boxAt(boxes: readonly HitBox[], x: number, y: number): HitBox | undefined {
  return [...boxes]
    .reverse()
    .find(({ box }) => x >= box[0] && x < box[2] && y >= box[1] && y < box[3]);
}

const pickRadius = (node: WorldMapNode): number => WORLD_MAP_PICK_RADIUS_PX[node.kind];
const heartRadius = (): number => WORLD_MAP_PICK_HEART_PX;

/** L'étape, la ville ou le lieu le plus proche de ce point de carte, dans le rayon donné en pixels CSS. */
function nearestNode(
  { nodes, map: { x, y }, zoom }: PickOptions,
  radiusOf: (node: WorldMapNode) => number,
): string | null {
  let best: string | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const node of nodes) {
    const radius = radiusOf(node) / zoom;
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
 * Le nœud visé : un nom, sinon le cœur d'un rond, sinon une icône, sinon le rond le plus proche, sinon le
 * sauvage qui se tient là. Un sauvage qui déborde sur l'étape voisine ne prend donc jamais le clic de celle-ci.
 */
export function pickNode(options: PickOptions): string | null {
  const { canvas, sites, sightings } = options;
  const site = boxAt(sites, canvas.x, canvas.y);
  if (site?.isName) {
    return site.id;
  }
  return (
    nearestNode(options, heartRadius) ??
    site?.id ??
    nearestNode(options, pickRadius) ??
    boxAt(sightings, canvas.x, canvas.y)?.id ??
    null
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
