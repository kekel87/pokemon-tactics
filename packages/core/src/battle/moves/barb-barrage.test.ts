import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.45);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const poisoned = { statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] };

describe("Multitoxik (barb-barrage)", () => {
  it("can poison the target", () => {
    const { foe } = playMove("barb-barrage");

    expect(foe.statusEffects.map((status) => status.type)).toEqual([StatusType.Poisoned]);
  });

  it("does not poison past its 50 percent chance", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.6);
    const { foe } = playMove("barb-barrage");

    expect(foe.statusEffects).toEqual([]);
  });

  it("doubles its power on a poisoned target", () => {
    const base = damageTo(playMove("barb-barrage").events, "foe");
    const doubled = damageTo(playMove("barb-barrage", { foe: poisoned }).events, "foe");

    expect(doubled / base).toBeGreaterThan(1.8);
    expect(doubled / base).toBeLessThan(2.2);
  });
});
