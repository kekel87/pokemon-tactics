import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALLY_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Queulonage (shed-tail)", () => {
  it("pays half the user's HP for a Clone on the ally", () => {
    const { caster, ally } = playMove("shed-tail", { ally: {}, at: ALLY_TILE });

    expect(caster.currentHp).toBe(200);
    expect(ally().substituteHp).toBe(100);
  });

  it("costs nothing when it fails", () => {
    const poor = playMove("shed-tail", { caster: { currentHp: 200 }, ally: {}, at: ALLY_TILE });
    expect(poor.caster.currentHp).toBe(200);
    expect(poor.ally().substituteHp).toBeUndefined();

    const covered = playMove("shed-tail", { ally: { substituteHp: 10 }, at: ALLY_TILE });
    expect(covered.caster.currentHp).toBe(400);
  });
});
