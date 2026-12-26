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

/** Ce qui se clique autour d'un nom, l'écart (`gap`) qui le sépare de son icône compris. */
export const labelHitBox = ([left, top, right, bottom]: Box, gap: number): Box => [
  left - gap,
  top - gap,
  right + gap,
  bottom + gap,
];

/** Une étape de `steps` disparaît-elle sous ce nom, bord cliquable compris ? Elle ne pourrait plus se viser. */
export function hidesStep(box: Box, steps: readonly Point[], gap: number): boolean {
  const hit = labelHitBox(box, gap);
  return steps.some((step) => contains(hit, step));
}

/** La première place libre qui ne cache aucune étape (`steps`, le centre de leur rond), sinon la première libre. */
export function clearOfSteps(
  freeOptions: readonly Box[],
  steps: readonly Point[],
  gap: number,
): Box | undefined {
  return freeOptions.find((box) => !hidesStep(box, steps, gap)) ?? freeOptions[0];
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
