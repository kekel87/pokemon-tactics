import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { StatusType } from "../../enums/status-type";
import { Weather } from "../../enums/weather";
import { playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "hydro-steam";

function forecast(options: Parameters<typeof setupMove>[1] = {}) {
  const damage = setupMove(MOVE, options).engine.previewMove("caster", MOVE, "foe")?.damage;
  if (!damage) {
    throw new Error("no forecast");
  }
  return damage;
}

const umbrella = { heldItemId: HeldItemId.UtilityUmbrella };

function dealt(options: Parameters<typeof playMove>[1]): number {
  const { foe } = playMove(MOVE, options);
  const damage = foe.maxHp - foe.currentHp;
  const { min, max } = forecast(options);
  expect(damage).toBeGreaterThanOrEqual(min);
  expect(damage).toBeLessThanOrEqual(max);
  return damage;
}

describe("Hydrovapeur (hydro-steam)", () => {
  it("gains half its power under the sun, as under the rain", () => {
    const plain = dealt({});
    expect(dealt({ weather: Weather.Sun }) / plain).toBeCloseTo(1.5, 1);
    expect(dealt({ weather: Weather.Rain }) / plain).toBeCloseTo(1.5, 1);
  });

  it("loses half of it if its user holds Parapluie Solide", () => {
    expect(dealt({ weather: Weather.Sun, caster: umbrella }) / dealt({})).toBeCloseTo(0.5, 1);
  });

  it("goes through the Parapluie Solide of its target in the sun, not in the rain", () => {
    const plain = dealt({});
    expect(dealt({ weather: Weather.Sun, foe: umbrella }) / plain).toBeCloseTo(1.5, 1);
    expect(dealt({ weather: Weather.Rain, foe: umbrella })).toBe(plain);
  });

  it("does not gain from a sun put out by Ciel Gris", () => {
    expect(dealt({ weather: Weather.Sun, foe: { abilityId: "cloud-nine" } })).toBe(dealt({}));
  });

  it("thaws its target", () => {
    const { foe } = playMove(MOVE, {
      foe: { statusEffects: [{ type: StatusType.Frozen, remainingTurns: null }] },
    });
    expect(foe.statusEffects).toEqual([]);
  });
});
