import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Os Ombre (shadow-bone)", () => {
  it("lowers Defense one time in five", () => {
    const defenseAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return playMove("shadow-bone").foe.statStages[StatName.Defense];
    };
    expect(defenseAt(0.19)).toBe(-1);
    expect(defenseAt(0.21)).toBe(0);
  });

  it("does nothing to a Normal type", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { events, foe } = playMove("shadow-bone", {
      foe: { typeOverride: [PokemonType.Normal] },
    });
    expect(damageTo(events, "foe")).toBe(0);
    expect(foe.statStages[StatName.Defense]).toBe(0);
  });
});
