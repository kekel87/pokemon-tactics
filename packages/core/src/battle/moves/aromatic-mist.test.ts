import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { ALLY_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Brume Capiteuse (aromatic-mist)", () => {
  it("raises an adjacent ally's Sp. Def", () => {
    const { ally } = playMove("aromatic-mist", { ally: {}, at: ALLY_TILE });

    expect(ally().statStages[StatName.SpDefense]).toBe(1);
  });
});
