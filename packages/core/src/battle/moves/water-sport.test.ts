import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CASTER_TILE, FOE_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Tourniquet (water-sport)", () => {
  it("cuts Fire moves to a third for a target inside, even from outside", () => {
    const { engine, state } = playMove("water-sport", {
      foe: { position: { x: 3, y: 2 } },
      at: CASTER_TILE,
    });
    const zone = state.fieldGlobalZones[0];
    if (!zone) {
      throw new Error("no zone");
    }
    const inside = engine.estimateDamage("foe", "flamethrower", "caster")?.max ?? 0;
    zone.tiles = zone.tiles.filter((tile) => tile.x !== FOE_TILE.x || tile.y !== FOE_TILE.y);
    const fromOutside = engine.estimateDamage("foe", "flamethrower", "caster")?.max ?? 0;
    zone.tiles = [];
    const without = engine.estimateDamage("foe", "flamethrower", "caster")?.max ?? 0;

    expect(fromOutside).toBe(inside);
    expect(without / inside).toBeGreaterThan(2.5);
  });
});
