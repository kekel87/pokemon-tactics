import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Camouflage (camouflage)", () => {
  it("turns Normal on plain ground", () => {
    const { caster } = playMove("camouflage", {
      caster: { typeOverride: [PokemonType.Fire] },
      at: CASTER_TILE,
    });

    expect(caster.typeOverride).toEqual([PokemonType.Normal]);
  });
});
