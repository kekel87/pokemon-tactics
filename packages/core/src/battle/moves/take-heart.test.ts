import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, playMove } from "../../testing";

const paralyzed = () => ({ statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] });

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Extravaillance (take-heart)", () => {
  it("cures the user alone and raises its Sp. Atk and Sp. Def", () => {
    const { caster, ally } = playMove("take-heart", {
      caster: { ...paralyzed() },
      ally: { ...paralyzed() },
      at: CASTER_TILE,
    });

    expect(caster.statusEffects).toEqual([]);
    expect(caster.statStages[StatName.SpAttack]).toBe(1);
    expect(caster.statStages[StatName.SpDefense]).toBe(1);
    expect(ally().statusEffects).toHaveLength(1);
  });
});
