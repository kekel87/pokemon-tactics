import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { damageTo, playMove, setupMove, volatile } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const WONDER_GUARD = { abilityId: "wonder-guard" };

describe("Garde Mystik judges the matchup the hit really has", () => {
  it.each<[string, string, Partial<PokemonInstance>, boolean]>([
    ["Lyophilisation on Water", "freeze-dry", { typeOverride: [PokemonType.Water] }, true],
    ["Laser Glace on Water", "ice-beam", { typeOverride: [PokemonType.Water] }, false],
    [
      "Close Combat on an identified Ghost and Normal type",
      "close-combat",
      {
        typeOverride: [PokemonType.Ghost, PokemonType.Normal],
        ...volatile(StatusType.Identified),
      },
      true,
    ],
  ])("%s", (_label, moveId, foe, goesThrough) => {
    const board = { foe: { ...foe, ...WONDER_GUARD } };
    const { engine } = setupMove(moveId, board);

    expect(engine.isMoveWastedOn("caster", moveId, "foe", true)).toBe(!goesThrough);
    expect(damageTo(playMove(moveId, board).events, "foe") > 0).toBe(goesThrough);
  });
});
