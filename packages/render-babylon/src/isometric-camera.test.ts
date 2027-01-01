import { describe, expect, it } from "vitest";
import { shiftIntoView } from "./isometric-camera.js";

describe("bringing tiles into view", () => {
  it.each([
    ["already inside", [-2, 3], 0],
    ["past the top", [2, 7], 2],
    ["past the bottom", [-9, -6], -4],
    ["too wide to fit, so centred", [-5, 9], 2],
    ["nothing to show", [], 0],
  ])("slides no more than needed: %s", (_, values, shift) => {
    expect(shiftIntoView(values, -5, 5)).toBe(shift);
  });
});
