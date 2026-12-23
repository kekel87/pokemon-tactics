import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { PokemonType } from "../../enums/pokemon-type";
import { eventTypes, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Maléfice Sylvain (forests-curse)", () => {
  it("adds the Grass type, in place of the one Halloween added", () => {
    const { engine } = playMove("forests-curse", {
      caster: { moveIds: ["forests-curse", "flamethrower"] },
      foe: { typeOverride: [PokemonType.Normal], addedType: PokemonType.Ghost },
    });

    expect(engine.getPokemonTypes("foe")).toEqual([PokemonType.Normal, PokemonType.Grass]);
    expect(engine.estimateDamage("caster", "flamethrower", "foe")?.effectiveness).toBe(2);
  });

  it("shelters its target from powders and Vampigraine like any Grass type", () => {
    const { foe } = playMove("sleep-powder", {
      foe: { typeOverride: [PokemonType.Normal], addedType: PokemonType.Grass },
    });
    expect(foe.statusEffects).toEqual([]);
  });

  it("fails on a Grass type", () => {
    const { events, foe } = playMove("forests-curse", {
      foe: { typeOverride: [PokemonType.Grass] },
    });
    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(foe.addedType).toBeUndefined();
  });
});
