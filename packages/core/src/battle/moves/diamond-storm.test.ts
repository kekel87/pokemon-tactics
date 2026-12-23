import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Rolls that let every shot in, and the boost when asked for. */
function roll(value: number): void {
  vi.spyOn(Math, "random").mockReturnValue(value);
}

describe("Orage Adamantin (diamond-storm)", () => {
  it("raises its user's Defense by two, once for all the foes hit", () => {
    const { events, caster, ally } = playMove("diamond-storm", {
      ally: { playerId: PlayerId.Player2, position: { x: 4, y: 2 } },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(ally().currentHp).toBeLessThan(400);
    expect(caster.statStages[StatName.Defense]).toBe(2);
  });

  it("fails to raise it one time out of two", () => {
    roll(0.6);
    expect(playMove("diamond-storm").caster.statStages[StatName.Defense]).toBe(0);
  });

  it("gives up the boost for power with Sans Limite, and keeps it against Écran Poudre", () => {
    const sheer = playMove("diamond-storm", { caster: { abilityId: "sheer-force" } });
    expect(sheer.caster.statStages[StatName.Defense]).toBe(0);
    expect(damageTo(sheer.events, "foe")).toBeGreaterThan(
      damageTo(playMove("diamond-storm").events, "foe"),
    );

    const dusty = playMove("diamond-storm", { foe: { abilityId: "shield-dust" } });
    expect(dusty.caster.statStages[StatName.Defense]).toBe(2);
  });

  it("raises nothing when Abri stops it", () => {
    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const { caster } = playMove("diamond-storm", { foe: { activeDefense } });

    expect(caster.statStages[StatName.Defense]).toBe(0);
  });
});
