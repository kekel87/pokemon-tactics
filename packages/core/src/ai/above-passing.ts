/** Passing face to the foe: worth less than any step towards it, even a single one into the swamp. */
export const FACING_THE_FOE = 0.4;
/** The least that a turn spent hurting a foe is worth. */
export const JUST_ABOVE_PASSING = FACING_THE_FOE + 0.01;
/** Scores from here up already beat passing: they stay as they are. */
export const UNTOUCHED_FROM = 0.5;
const SPAN = UNTOUCHED_FROM - JUST_ABOVE_PASSING;

/**
 * Squeezes the lower scores between passing and `UNTOUCHED_FROM` without changing their order. Two
 * mons that resist each other would otherwise face off for ever. Divisions only: both players of an
 * online battle must get the very same number.
 */
export function abovePassing(score: number): number {
  return score >= UNTOUCHED_FROM
    ? score
    : JUST_ABOVE_PASSING + SPAN / (1 + (UNTOUCHED_FROM - score) / SPAN);
}
