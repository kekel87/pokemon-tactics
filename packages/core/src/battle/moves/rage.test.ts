import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { endTurnsUntil, playMove, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Frénésie (rage)", () => {
  it("makes its user rage until its next turn", () => {
    const battle = playMove("rage");
    expect(battle.caster.volatileStatuses.map((v) => v.type)).toContain(StatusType.Raging);

    endTurnsUntil(battle, "caster");
    expect(battle.caster.volatileStatuses).toEqual([]);
  });

  it("raises Attack by one on a hit taken", () => {
    const { foe } = playMove("tackle", { foe: volatile(StatusType.Raging, 1) });

    expect(foe.statStages[StatName.Attack]).toBe(1);
  });
});
