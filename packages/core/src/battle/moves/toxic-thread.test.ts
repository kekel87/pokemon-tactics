import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fil Toxique (toxic-thread)", () => {
  it("poisons and slows the target", () => {
    const { foe } = playMove("toxic-thread");

    expect(foe.statusEffects.map((status) => status.type)).toEqual([StatusType.Poisoned]);
    expect(foe.statStages[StatName.Speed]).toBe(-1);
  });

  it("still slows a target immune to poison", () => {
    const { foe } = playMove("toxic-thread", { foe: { typeOverride: [PokemonType.Steel] } });

    expect(foe.statusEffects).toEqual([]);
    expect(foe.statStages[StatName.Speed]).toBe(-1);
  });
});
