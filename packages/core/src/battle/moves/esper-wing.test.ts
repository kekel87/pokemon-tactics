import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { eventTypes, foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ailes Psycho (esper-wing)", () => {
  it("speeds its user up once it has struck", () => {
    const battle = playMove("esper-wing");
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.caster.statStages[StatName.Speed]).toBe(1);
  });

  it("lands a critical hit one time in eight", () => {
    const critsAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return eventTypes(playMove("esper-wing").events).includes(BattleEventType.CriticalHit);
    };
    expect(critsAt(0.12)).toBe(true);
    expect(critsAt(0.13)).toBe(false);
  });
});
