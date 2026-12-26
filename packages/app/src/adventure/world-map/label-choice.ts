import { type Box, overlaps } from "./world-map-picking";

/** Un point, en pixels de canvas. */
type Point = readonly [number, number];

const overlapArea = (first: Box, second: Box): number =>
  overlaps(first, second)
    ? (Math.min(first[2], second[2]) - Math.max(first[0], second[0])) *
      (Math.min(first[3], second[3]) - Math.max(first[1], second[1]))
    : 0;

const covered = (box: Box, others: readonly Box[]): number =>
  others.reduce((sum, other) => sum + overlapArea(box, other), 0);

const contains = (box: Box, [x, y]: Point): boolean =>
  x >= box[0] && x < box[2] && y >= box[1] && y < box[3];

/**
 * La première place libre qui ne cache aucune étape (`steps`, le centre de leur rond) : sous un nom, une étape ne se
 * voit ni ne se clique. Si toutes en cachent une, la première place libre.
 */
export function clearOfSteps(
  freeOptions: readonly Box[],
  steps: readonly Point[],
): Box | undefined {
  return freeOptions.find((box) => !steps.some((step) => contains(box, step))) ?? freeOptions[0];
}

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
