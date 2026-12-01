import type { WorldMapGraph } from "./world-map-graph";

/** Cosinus du demi-angle du cône de recherche (45°), avec une marge d'arrondi. */
const CONE_MIN_COSINE = Math.SQRT1_2 - 1e-9;
const TIE = 1e-9;

/**
 * Voisin du graphe vers lequel saute le curseur quand on pousse (`dx`, `dy`) : celui dont la direction est la plus
 * proche en angle, dans un cône de 45° de chaque côté, départagé par la distance ; `null` si le cône est vide.
 * Comparé par cosinus (produit scalaire) : le core n'utilise pas de fonction trigonométrique (déterminisme).
 */
export function findNeighbourInDirection(
  graph: WorldMapGraph,
  from: string,
  dx: number,
  dy: number,
): string | null {
  const pushed = dx * dx + dy * dy;
  if (pushed === 0) {
    return null;
  }
  const origin = graph.node(from);
  let best: { id: string; cosine: number; distance: number } | null = null;
  for (const step of graph.neighbours(from)) {
    const target = graph.node(step.to);
    const offsetX = target.x - origin.x;
    const offsetY = target.y - origin.y;
    const distance = offsetX * offsetX + offsetY * offsetY;
    if (distance === 0) {
      continue;
    }
    const cosine = (offsetX * dx + offsetY * dy) / Math.sqrt(distance * pushed);
    if (cosine < CONE_MIN_COSINE) {
      continue;
    }
    if (
      !best ||
      cosine > best.cosine + TIE ||
      (cosine >= best.cosine - TIE && distance < best.distance)
    ) {
      best = { id: step.to, cosine, distance };
    }
  }
  return best?.id ?? null;
}
