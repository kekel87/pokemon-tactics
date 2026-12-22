import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";

const grass = { typeOverride: [PokemonType.Grass] };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fertilisation (rototiller)", () => {
  it("raises both attacking stats of grounded Grass types, both camps", () => {
    const { caster, foe, ally } = playMove("rototiller", {
      caster: grass,
      foe: grass,
      ally: { typeOverride: [PokemonType.Grass, PokemonType.Flying] },
      at: CASTER_TILE,
    });

    for (const pokemon of [caster, foe]) {
      expect(pokemon.statStages[StatName.Attack]).toBe(1);
      expect(pokemon.statStages[StatName.SpAttack]).toBe(1);
    }
    expect(ally().statStages[StatName.Attack]).toBe(0);
  });
});
