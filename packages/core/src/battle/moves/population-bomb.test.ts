import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { HeldItemId } from "../../enums/held-item-id";
import { StatusType } from "../../enums/status-type";
import { playMove, setupMove, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "population-bomb";

function forecast(options: Parameters<typeof setupMove>[1] = {}) {
  const damage = setupMove(MOVE, options).engine.previewMove("caster", MOVE, "foe")?.damage;
  if (!damage) {
    throw new Error("no forecast");
  }
  return damage;
}

const dice = { heldItemId: HeldItemId.LoadedDice };
const skilled = { abilityId: "skill-link" };
const sturdyFoe = { currentHp: 4000, maxHp: 4000 };

function hits(caster: Parameters<typeof playMove>[1] = {}): number {
  const { events } = playMove(MOVE, { foe: sturdyFoe, ...caster });
  const total = events.find((event) => event.type === BattleEventType.MultiHitComplete);
  return total?.type === BattleEventType.MultiHitComplete ? total.totalHits : 0;
}

/** The first `sure` accuracy rolls succeed, the next ones fail. */
function missAfter(sure: number) {
  let calls = 0;
  vi.spyOn(Math, "random").mockImplementation(() => (calls++ < sure ? 0.3 : 0.95));
}

describe("Prolifération (population-bomb)", () => {
  it("strikes ten times when every roll succeeds", () => {
    expect(hits()).toBe(10);
  });

  it("stops at its first miss", () => {
    missAfter(5);
    const total = hits();
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThan(10);
  });

  it("strikes ten times with Multi-Coups once the first hit lands", () => {
    missAfter(1);
    expect(hits({ caster: skilled })).toBe(10);
  });

  it.each([
    [
      "a foe left open by Charge Glaive",
      { foe: { ...sturdyFoe, ...volatile(StatusType.Exposed) } },
    ],
    ["a foe that floats", { foe: { ...sturdyFoe, ...volatile(StatusType.Telekinesis) } }],
    ["Annule Garde", { caster: { abilityId: "no-guard" } }],
    ["Annule Garde across", { foe: { ...sturdyFoe, abilityId: "no-guard" } }],
    ["Verrouillage", { caster: volatile(StatusType.LockedOn) }],
  ])("strikes ten times for sure with %s, as forecast", (_reason, options) => {
    const { min, max } = forecast({ foe: sturdyFoe, ...options });
    expect(min).toBeGreaterThan(max * 0.8);
    vi.spyOn(Math, "random").mockReturnValue(0.95);
    expect(hits(options)).toBe(10);
  });

  it.each([
    [0, 4],
    [0.5, 7],
    [0.89, 10],
  ])("strikes four to ten times with Dé Pipé: a draw of %d makes %d hits", (draw, expected) => {
    vi.spyOn(Math, "random").mockReturnValue(draw);
    expect(hits({ caster: dice })).toBe(expected);
  });

  it("promises one hit, ten with Multi-Coups, four with Dé Pipé, ten at best", () => {
    const plain = forecast();
    expect(plain.max).toBe(forecast({ caster: skilled }).max);
    expect(forecast({ caster: skilled }).min).toBe(plain.min * 10);
    expect(forecast({ caster: dice }).min).toBe(plain.min * 4);
    expect(forecast({ caster: dice }).max).toBe(plain.max);
    expect(plain.likely).toBeLessThan(forecast({ caster: dice }).likely);
  });

  it("is a cutting contact move", () => {
    const { caster } = playMove(MOVE, { foe: { ...sturdyFoe, abilityId: "rough-skin" } });
    expect(caster.currentHp).toBe(0);
    expect(forecast({ caster: { abilityId: "sharpness" } }).max).toBeGreaterThan(forecast().max);
  });
});
