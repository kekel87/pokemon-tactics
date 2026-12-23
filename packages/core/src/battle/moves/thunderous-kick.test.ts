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

describe("Coup Fulgurant (thunderous-kick)", () => {
  it("always lowers Defense once it has struck", () => {
    const battle = playMove("thunderous-kick");
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.foe.statStages[StatName.Defense]).toBe(-1);
  });

  it("lowers nothing when Abri stops it", () => {
    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const { foe } = playMove("thunderous-kick", { foe: { activeDefense } });
    expect(foe.statStages[StatName.Defense]).toBe(0);
  });

  it("is a contact move", () => {
    const { caster } = playMove("thunderous-kick", { foe: { abilityId: "rough-skin" } });
    expect(caster.currentHp).toBeLessThan(400);
  });
});
