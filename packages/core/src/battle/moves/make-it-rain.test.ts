import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ruée d'Or (make-it-rain)", () => {
  it("lowers its user's Special Attack by two, once for all the foes hit", () => {
    const { caster, foe, ally } = playMove("make-it-rain", {
      ally: { playerId: PlayerId.Player2, position: { x: 4, y: 2 } },
    });

    expect(foe.currentHp).toBeLessThan(400);
    expect(ally().currentHp).toBeLessThan(400);
    expect(caster.statStages[StatName.SpAttack]).toBe(-2);
  });
});
