import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove, selectableMoves, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Garde-à-Joues (stuff-cheeks)", () => {
  it("eats the held berry and raises Defense by two", () => {
    const { caster } = playMove("stuff-cheeks", {
      caster: { heldItemId: HeldItemId.SitrusBerry, currentHp: 100 },
      at: CASTER_TILE,
    });

    expect(caster.heldItemId).toBeUndefined();
    expect(caster.ateBerryThisBattle).toBe(true);
    expect(caster.currentHp).toBeGreaterThan(100);
    expect(caster.statStages[StatName.Defense]).toBe(2);
  });

  it("can't be picked without a berry", () => {
    expect(selectableMoves(setupMove("stuff-cheeks"))).toEqual(new Set());
  });
});
