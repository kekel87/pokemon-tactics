import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Coup Victoire (v-create)", () => {
  it("dashes to the foe, then lowers its user's Defense, Sp. Def and Speed", () => {
    const at = { x: 5, y: 2 };
    const { caster, events } = playMove("v-create", { at, foe: { position: at } });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(caster.position).toEqual({ x: 4, y: 2 });
    expect(caster.statStages).toMatchObject({
      [StatName.Attack]: 0,
      [StatName.Defense]: -1,
      [StatName.SpDefense]: -1,
      [StatName.Speed]: -1,
    });
  });
});
