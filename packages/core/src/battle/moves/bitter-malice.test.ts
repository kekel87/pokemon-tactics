import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { StatName } from "../../enums/stat-name";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Cœur de Rancœur (bitter-malice)", () => {
  it("always lowers Attack once it has struck", () => {
    const battle = playMove("bitter-malice");
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.foe.statStages[StatName.Attack]).toBe(-1);
  });

  it("lowers nothing when Abri stops it", () => {
    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const { foe } = playMove("bitter-malice", { foe: { activeDefense } });
    expect(foe.statStages[StatName.Attack]).toBe(0);
  });
});
