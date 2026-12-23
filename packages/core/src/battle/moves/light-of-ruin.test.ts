import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Lumière du Néant (light-of-ruin)", () => {
  it("takes from its user half of what it deals", () => {
    const battle = playMove("light-of-ruin");
    const dealt = foreseenDamage(battle);
    expect(dealt).toBeGreaterThan(0);
    expect(battle.caster.currentHp).toBe(400 - Math.floor(dealt / 2));
  });

  it("costs nothing to Tête de Roc", () => {
    const { caster } = playMove("light-of-ruin", { caster: { abilityId: "rock-head" } });
    expect(caster.currentHp).toBe(400);
  });
});
