import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { damageTo, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Tir de Précision (snipe-shot)", () => {
  it("reaches a foe four tiles away", () => {
    const at = { x: 5, y: 2 };
    const { events } = playMove("snipe-shot", {
      at,
      caster: { position: { x: 1, y: 2 } },
      foe: { position: at },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });

  it("lands critical hits more often", () => {
    const preview = setupMove("snipe-shot").engine.previewMove("caster", "snipe-shot", "foe");

    expect(preview?.critChance).toBeCloseTo(1 / 8);
  });
});
