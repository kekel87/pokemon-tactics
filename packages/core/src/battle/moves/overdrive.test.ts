import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerId } from "../../enums/player-id";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Overdrive (overdrive)", () => {
  it("strikes everybody in a cone", () => {
    const { events } = playMove("overdrive", {
      foe: { position: { x: 4, y: 3 } },
      ally: { playerId: PlayerId.Player2, position: { x: 3, y: 2 } },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(damageTo(events, "ally")).toBeGreaterThan(0);
  });

  it("goes through a Clone, but not through Anti-Bruit", () => {
    expect(playMove("overdrive", { foe: { substituteHp: 100 } }).foe.currentHp).toBeLessThan(400);
    expect(playMove("overdrive", { foe: { abilityId: "soundproof" } }).foe.currentHp).toBe(400);
  });
});
