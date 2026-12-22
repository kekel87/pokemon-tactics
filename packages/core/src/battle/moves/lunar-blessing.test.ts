import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, playMove } from "../../testing";

const paralyzed = () => ({ statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] });

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Prière Lunaire (lunar-blessing)", () => {
  it("heals a quarter and cures the user and close allies, never a foe", () => {
    const hurt = { currentHp: 100, ...paralyzed() };
    const { caster, ally, foe } = playMove("lunar-blessing", {
      caster: hurt,
      ally: { currentHp: 100, ...paralyzed() },
      foe: { currentHp: 100, ...paralyzed() },
      at: CASTER_TILE,
    });

    expect(caster.currentHp).toBe(200);
    expect(ally().currentHp).toBe(200);
    expect(ally().statusEffects).toEqual([]);
    expect(foe.currentHp).toBe(100);
    expect(foe.statusEffects).toHaveLength(1);
  });
});
