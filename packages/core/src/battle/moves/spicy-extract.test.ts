import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const stagesOf = ({ statStages }: PokemonInstance) => [
  statStages[StatName.Attack],
  statStages[StatName.Defense],
];

describe("Habanerage (spicy-extract)", () => {
  it("arms the foe and lays it bare, without ever missing", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    expect(stagesOf(playMove("spicy-extract").foe)).toEqual([2, -2]);
  });

  it("is sent back by Miroir Magik, and stopped by a Clone", () => {
    const mirrored = playMove("spicy-extract", { foe: { abilityId: "magic-bounce" } });
    expect(stagesOf(mirrored.foe)).toEqual([0, 0]);
    expect(stagesOf(mirrored.caster)).toEqual([2, -2]);

    expect(stagesOf(playMove("spicy-extract", { foe: { substituteHp: 100 } }).foe)).toEqual([0, 0]);
  });

  it("still arms Corps Sain, whose Defense holds", () => {
    expect(stagesOf(playMove("spicy-extract", { foe: { abilityId: "clear-body" } }).foe)).toEqual([
      2, 0,
    ]);
  });
});
