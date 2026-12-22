import { describe, expect, it } from "vitest";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { MockPokemon } from "../testing";
import { disposableCopy } from "./disposable-copy";

describe("disposableCopy", () => {
  it("leaves the original untouched when the copy is written to", () => {
    const original = MockPokemon.fresh(MockPokemon.base, {
      statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
    });
    const before = JSON.stringify(original);
    const copy = disposableCopy(original);
    copy.currentHp = 1;
    copy.statStages[StatName.Speed] = 6;
    copy.derivedStats.movement = 99;
    copy.statusEffects.splice(0);
    copy.volatileStatuses.push({ type: StatusType.Confused, remainingTurns: 2 });

    expect(JSON.stringify(original)).toBe(before);
  });
});
