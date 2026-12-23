import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Weather } from "../../enums/weather";
import { damageTo, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Rayon Spectral (moongeist-beam)", () => {
  it("goes through everyone on five tiles, allies included", () => {
    const at = { x: 5, y: 2 };
    const { ally, events } = playMove("moongeist-beam", {
      at,
      caster: { position: { x: 0, y: 2 } },
      foe: { position: at },
      ally: { position: { x: 2, y: 2 } },
    });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(ally().currentHp).toBeLessThan(400);
  });

  it("reaches an ally with Télépathe", () => {
    const { ally } = playMove("moongeist-beam", {
      foe: { position: { x: 4, y: 2 } },
      ally: { position: { x: 3, y: 2 }, abilityId: "telepathy" },
      at: { x: 4, y: 2 },
    });
    expect(ally().currentHp).toBeLessThan(400);
  });

  it("ignores Don Floral under the sun", () => {
    const inTheSun = (abilityId?: string) => {
      const { engine, state } = setupMove("moongeist-beam", { foe: { abilityId } });
      state.weather = Weather.Sun;
      return engine.estimateDamage("caster", "moongeist-beam", "foe");
    };
    expect(inTheSun("flower-gift")).toEqual(inTheSun());
  });

  it("is not wasted on Garde Mystik, which stops an ordinary Ghost move", () => {
    const { engine } = setupMove("moongeist-beam", {
      caster: { moveIds: ["moongeist-beam", "shadow-ball"] },
      foe: { abilityId: "wonder-guard" },
    });
    expect(engine.isMoveWastedOn("caster", "moongeist-beam", "foe", true)).toBe(false);
    expect(engine.isMoveWastedOn("caster", "shadow-ball", "foe", true)).toBe(true);
  });
});
