import { describe, expect, it } from "vitest";
import { leastCovering } from "./label-choice";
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
