import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const frozen = { statusEffects: [{ type: StatusType.Frozen, remainingTurns: null }] };

describe("Mortier Matcha (matcha-gotcha)", () => {
  it("gives back half of the damage", () => {
    const { events, caster } = playMove("matcha-gotcha", { caster: { currentHp: 100 } });
    const dealt = damageTo(events, "foe");
    expect(dealt).toBeGreaterThan(0);
    expect(Math.abs(caster.currentHp - 100 - dealt / 2)).toBeLessThanOrEqual(1);
  });

  it("burns one time in five", () => {
    expect(playMove("matcha-gotcha").foe.statusEffects).toEqual([]);
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    expect(playMove("matcha-gotcha").foe.statusEffects[0]?.type).toBe(StatusType.Burned);
  });

  it("thaws its user and its target", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster, foe } = playMove("matcha-gotcha", { caster: frozen, foe: frozen });
    expect(caster.statusEffects).toEqual([]);
    expect(foe.statusEffects).toEqual([]);
  });
});
