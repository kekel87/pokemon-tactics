import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { eventTypes, foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Triple Flèche (triple-arrows)", () => {
  const shotAt = (roll: number, abilityId = "run-away") => {
    vi.spyOn(Math, "random").mockReturnValue(roll);
    const battle = playMove("triple-arrows", { foe: { abilityId } });
    return {
      battle,
      defense: battle.foe.statStages[StatName.Defense],
      isFrightened: battle.foe.volatileStatuses.some(({ type }) => type === StatusType.Flinch),
    };
  };

  it("lowers Defense one time in two, and frightens three times out of ten", () => {
    expect(foreseenDamage(shotAt(0.29).battle)).toBeGreaterThan(0);
    expect(shotAt(0.29)).toMatchObject({ defense: -1, isFrightened: true });
    expect(shotAt(0.31)).toMatchObject({ defense: -1, isFrightened: false });
    expect(shotAt(0.51)).toMatchObject({ defense: 0, isFrightened: false });
  });

  it("does neither to Écran Poudre", () => {
    expect(shotAt(0.29, "shield-dust")).toMatchObject({ defense: 0, isFrightened: false });
  });

  it("lands a critical hit one time in eight", () => {
    const { events } = shotAt(0.12).battle;
    expect(eventTypes(events)).toContain(BattleEventType.CriticalHit);
    expect(eventTypes(shotAt(0.13).battle.events)).not.toContain(BattleEventType.CriticalHit);
  });
});
