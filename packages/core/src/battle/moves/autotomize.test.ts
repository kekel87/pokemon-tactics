import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";
import { effectiveWeight } from "../effective-weight";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Allègement (autotomize)", () => {
  it("raises Speed by two and sheds 100 kg, down to 0.1 kg", () => {
    const { caster } = playMove("autotomize", { caster: { weight: 150 }, at: CASTER_TILE });
    expect(caster.statStages[StatName.Speed]).toBe(2);
    expect(effectiveWeight(caster)).toBe(50);

    const light = playMove("autotomize", { caster: { weight: 20 }, at: CASTER_TILE });
    expect(effectiveWeight(light.caster)).toBeCloseTo(0.1);
  });

  it("is forgotten once the user morphs", () => {
    const { caster } = playMove("transform", {
      caster: { weight: 150, weightReduction: 100 },
      foe: { weight: 80 },
    });

    expect(effectiveWeight(caster)).toBe(80);
  });
});
