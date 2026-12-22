import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, playMove, selectableMoves, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Trou Noir (dark-void)", () => {
  it("puts foes around the user to sleep", () => {
    const { foe } = playMove("dark-void", { caster: { definitionId: "darkrai" }, at: CASTER_TILE });

    expect(foe.statusEffects.map((status) => status.type)).toContain(StatusType.Asleep);
  });

  it("is out of reach of anybody but Darkrai", () => {
    expect(selectableMoves(setupMove("dark-void"))).toEqual(new Set());
  });
});
