import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonGender } from "../../enums/pokemon-gender";
import { StatName } from "../../enums/stat-name";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Séduction (captivate)", () => {
  it("lowers Sp. Atk by two only on the opposite gender", () => {
    const opposite = playMove("captivate", {
      caster: { gender: PokemonGender.Female },
      foe: { gender: PokemonGender.Male },
    });
    const same = playMove("captivate", {
      caster: { gender: PokemonGender.Male },
      foe: { gender: PokemonGender.Male },
    });

    expect(opposite.foe.statStages[StatName.SpAttack]).toBe(-2);
    expect(same.foe.statStages[StatName.SpAttack]).toBe(0);
  });

  it("does nothing to Benêt", () => {
    const { foe } = playMove("captivate", {
      caster: { gender: PokemonGender.Female },
      foe: { gender: PokemonGender.Male, abilityId: "oblivious" },
    });

    expect(foe.statStages[StatName.SpAttack]).toBe(0);
  });
});
