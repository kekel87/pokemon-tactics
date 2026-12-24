import { describe, expect, it } from "vitest";
import { StatName } from "../enums/stat-name";
import { MockBattle, MockPokemon } from "../testing";
import { currentSpeed } from "./current-speed";

describe("currentSpeed", () => {
  it("counts the stages on top of the stat", () => {
    const mon = MockPokemon.fresh(MockPokemon.base, {});
    const board = { state: MockBattle.stateFrom([mon]) };
    const calm = currentSpeed(board, mon);
    mon.statStages[StatName.Speed] = 2;

    expect(calm).toBe(mon.combatStats.speed);
    expect(currentSpeed(board, mon)).toBe(calm * 2);
  });
});
