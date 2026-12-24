import { describe, expect, it } from "vitest";
import { ignoresOrder } from "./obedience";

/** Sur les 256 tirages possibles des jeux, combien d'ordres ignorés. */
function ignoredRolls(level: number, cap: number): number {
  return Array.from({ length: 256 }, (_, roll) => roll / 256).filter((value) =>
    ignoresOrder(level, cap, () => value),
  ).length;
}

describe("ignoresOrder", () => {
  it("always obeys up to the cap, without drawing", () => {
    const never = (): number => {
      throw new Error("no draw expected");
    };

    expect(ignoresOrder(10, 10, never)).toBe(false);
    expect(ignoresOrder(69, 70, never)).toBe(false);
  });

  it("follows the games' formula above it: (level + cap) × roll / 256 reaches the cap", () => {
    // Niveau 30, plafond 10 : 40 × tirage / 256 ≥ 10 à partir de 64.
    expect(ignoredRolls(30, 10)).toBe(256 - 64);
    // Niveau 70, plafond 50 : 120 × tirage / 256 ≥ 50 à partir de 107.
    expect(ignoredRolls(70, 50)).toBe(256 - 107);
  });

  it("disobeys more the higher the level, less the higher the cap", () => {
    expect(ignoredRolls(70, 10)).toBeGreaterThan(ignoredRolls(30, 10));
    expect(ignoredRolls(70, 50)).toBeLessThan(ignoredRolls(70, 20));
  });
});
