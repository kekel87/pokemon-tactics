import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { damageTo, eventTypes, MockPokemon, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Magie Florale (flower-trick)", () => {
  it("never misses and always lands a critical hit", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const { events } = playMove("flower-trick", {
      foe: { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 6 } },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(eventTypes(events)).toContain(BattleEventType.CriticalHit);
  });

  it("lands no critical hit on Coque Armure", () => {
    const { events } = playMove("flower-trick", { foe: { abilityId: "shell-armor" } });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(eventTypes(events)).not.toContain(BattleEventType.CriticalHit);
  });
});
