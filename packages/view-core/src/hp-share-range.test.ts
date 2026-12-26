import { describe, expect, it } from "vitest";
import { hpShareRange } from "./hp-share-range.js";

describe("the share of a hidden HP bar a hit takes", () => {
  it.each([
    { min: 7, max: 8, maxHp: 100, shown: "7-8" },
    { min: 25, max: 25, maxHp: 100, shown: "25" },
    { min: 90, max: 118, maxHp: 100, shown: "90-100" },
    { min: 100, max: 118, maxHp: 100, shown: "100" },
    { min: 3414, max: 4018, maxHp: 100, shown: "100" },
    { min: 5, max: 6, maxHp: 0, shown: "0" },
  ])("reads $shown for $min to $max out of $maxHp", ({ min, max, maxHp, shown }) => {
    expect(hpShareRange({ min, max }, maxHp, "-")).toBe(shown);
  });
});
