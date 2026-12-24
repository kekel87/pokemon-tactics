import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { damageTo, playMove, selectableMoves, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Roue Libre (aura-wheel)", () => {
  it("dashes to the foe and raises Morpeko's Speed", () => {
    const at = { x: 5, y: 2 };
    const { caster, events } = playMove("aura-wheel", {
      at,
      caster: { definitionId: "morpeko" },
      foe: { position: at },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(caster.position).toEqual({ x: 4, y: 2 });
    expect(caster.statStages[StatName.Speed]).toBe(1);
  });

  it("is out of reach of anybody but Morpeko", () => {
    expect(selectableMoves(setupMove("aura-wheel"))).toEqual(new Set());
  });
});
