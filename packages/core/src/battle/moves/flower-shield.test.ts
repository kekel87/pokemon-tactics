import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Garde Florale (flower-shield)", () => {
  it("raises the Defense of Grass types only", () => {
    const { caster, foe } = playMove("flower-shield", {
      foe: { typeOverride: [PokemonType.Grass] },
      at: CASTER_TILE,
    });

    expect(foe.statStages[StatName.Defense]).toBe(1);
    expect(caster.statStages[StatName.Defense]).toBe(0);
  });
});
