import { expect, it } from "vitest";
import { abovePassing, FACING_THE_FOE } from "./above-passing";

const SCORES = [-40, -20, -5, -2.5, -1, -0.63, -0.1, 0, 0.2, 0.4, 0.49, 0.5, 0.51, 3, 20];

it("keeps the order of the attacks", () => {
  const lifted = SCORES.map(abovePassing);

  expect(lifted).toEqual([...lifted].sort((a, b) => a - b));
  expect(new Set(lifted).size).toBe(SCORES.length);
});

it("puts every attack above passing and leaves the good ones alone", () => {
  expect(Math.min(...SCORES.map(abovePassing))).toBeGreaterThan(FACING_THE_FOE);
  expect([0.5, 0.51, 3, 20].map(abovePassing)).toEqual([0.5, 0.51, 3, 20]);
});
