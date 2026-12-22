import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CASTER_TILE, playMove } from "../../testing";
import { effectiveCombatStats } from "../effective-combat-stats";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Astuce Force (power-trick)", () => {
  it("swaps raw Attack and Defense, and a second cast puts them back", () => {
    const combatStats = {
      hp: 400,
      attack: 40,
      defense: 90,
      spAttack: 50,
      spDefense: 50,
      speed: 50,
    };
    const { caster } = playMove("power-trick", { caster: { combatStats }, at: CASTER_TILE });
    expect(effectiveCombatStats(caster)).toMatchObject({ attack: 90, defense: 40 });

    const again = playMove("power-trick", {
      caster: { combatStats, attackStatOverride: 90, defenseStatOverride: 40 },
      at: CASTER_TILE,
    });
    expect(effectiveCombatStats(again.caster)).toMatchObject({ attack: 40, defense: 90 });
  });
});
