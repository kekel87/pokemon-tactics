import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Mur Fumigène (shelter)", () => {
  it("raises Defense by two", () => {
    const { caster } = playMove("shelter", { at: CASTER_TILE });
    expect(caster.statStages[StatName.Defense]).toBe(2);
  });
});
