import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Chgt Vitesse (shift-gear)", () => {
  it("raises its user's Speed by 2 and Attack by 1", () => {
    const { caster } = playMove("shift-gear", { at: CASTER_TILE });

    expect(caster.statStages[StatName.Speed]).toBe(2);
    expect(caster.statStages[StatName.Attack]).toBe(1);
  });
});
