import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Hyperceuse (hyper-drill)", () => {
  it("goes through Abri without taking it down", () => {
    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const { events, foe } = playMove("hyper-drill", { foe: { activeDefense } });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.activeDefense?.kind).toBe(DefensiveKind.Protect);
  });

  it("is not hurt by Pico-Défense, which it goes through", () => {
    const activeDefense = { kind: DefensiveKind.SpikyShield, appliedAtAction: 0 };
    const { caster, events } = playMove("hyper-drill", { foe: { activeDefense } });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(caster.currentHp).toBe(400);
  });
});
