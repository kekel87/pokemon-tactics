import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Danse Victoire (victory-dance)", () => {
  it("raises Attack, Defense and Speed by one", () => {
    const { statStages } = playMove("victory-dance", { at: CASTER_TILE }).caster;
    expect([
      statStages[StatName.Attack],
      statStages[StatName.Defense],
      statStages[StatName.Speed],
      statStages[StatName.SpAttack],
    ]).toEqual([1, 1, 1, 0]);
  });
});
