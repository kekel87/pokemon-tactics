import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Chant Antique (relic-song)", () => {
  it("strikes in a cone and may put to sleep", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.05);
    const { events, foe } = playMove("relic-song", { foe: { position: { x: 4, y: 3 } } });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.statusEffects[0]?.type).toBe(StatusType.Asleep);
  });

  it("leaves the foe awake nine times out of ten", () => {
    expect(playMove("relic-song").foe.statusEffects).toEqual([]);
  });

  it("goes through a Clone, but not through Anti-Bruit", () => {
    expect(playMove("relic-song", { foe: { substituteHp: 100 } }).foe.currentHp).toBeLessThan(400);
    expect(playMove("relic-song", { foe: { abilityId: "soundproof" } }).foe.currentHp).toBe(400);
  });
});
