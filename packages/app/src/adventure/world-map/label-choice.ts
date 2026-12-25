import { type Box, overlaps } from "./world-map-picking";

const overlapArea = (first: Box, second: Box): number =>
  overlaps(first, second)
    ? (Math.min(first[2], second[2]) - Math.max(first[0], second[0])) *
      (Math.min(first[3], second[3]) - Math.max(first[1], second[1]))
    : 0;

const covered = (box: Box, others: readonly Box[]): number =>
  others.reduce((sum, other) => sum + overlapArea(box, other), 0);

/**
 * La place d'un nom qui doit s'afficher même si aucune n'est libre : celle qui cache le moins d'autres noms,
 * puis, à égalité, le moins de décor (`scenery` : icônes, Red, sauvages). Sinon la première.
 */
export function leastCovering(
  options: readonly Box[],
  names: readonly Box[],
  scenery: readonly Box[],
): Box | undefined {
  return options
    .map((box) => ({ box, names: covered(box, names), scenery: covered(box, scenery) }))
    .sort((first, second) => first.names - second.names || first.scenery - second.scenery)[0]?.box;
}
