import { describe, expect, it } from "vitest";
import { clearOfSteps, hidesStep, leastCovering } from "./label-choice";
import type { Box } from "./world-map-picking";

const below: Box = [0, 20, 40, 30];
const above: Box = [0, -20, 40, -10];
const right: Box = [30, 0, 70, 10];

describe("leastCovering", () => {
  it("covers an icon rather than another name", () => {
    const name: Box = [10, 25, 50, 35];
    const icon: Box = [0, -20, 40, -10];
    expect(leastCovering([below, above], [name], [icon])).toBe(above);
  });

  it("takes the least covered name when every place covers one", () => {
    const names: Box[] = [
      [0, 20, 40, 30],
      [0, -20, 5, -10],
      [30, 0, 60, 10],
    ];
    expect(leastCovering([below, above, right], names, [])).toBe(above);
  });

  it("keeps the usual order between places that cover as much", () => {
    expect(leastCovering([below, above, right], [], [])).toBe(below);
  });
});

describe("clearOfSteps", () => {
  it("skips a place that hides a step of the route", () => {
    expect(clearOfSteps([right, above], [[50, 5]], 0)).toBe(above);
  });

  it("keeps the usual order when no step is hidden", () => {
    expect(clearOfSteps([below, above], [[50, 5]], 0)).toBe(below);
  });

  it("still names the town when every free place hides a step", () => {
    expect(clearOfSteps([right], [[50, 5]], 0)).toBe(right);
    expect(clearOfSteps([], [[50, 5]], 0)).toBeUndefined();
  });
});

describe("hidesStep", () => {
  it("tells whether a step disappears under the name", () => {
    expect(hidesStep(right, [[50, 5]], 0)).toBe(true);
    expect(hidesStep(below, [[50, 5]], 0)).toBe(false);
  });

  it("counts the edge that can be clicked around the name", () => {
    expect(hidesStep(below, [[41, 25]], 0)).toBe(false);
    expect(hidesStep(below, [[41, 25]], 2)).toBe(true);
  });
});
