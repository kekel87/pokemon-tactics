import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, eventTypes, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Assistance (assist)", () => {
  it("plays a move of an ally", () => {
    const { caster } = playMove("assist", {
      ally: { moveIds: ["swords-dance", "protect"] },
      at: CASTER_TILE,
    });

    expect(caster.statStages[StatName.Attack]).toBe(2);
  });

  it("fails without an eligible move", () => {
    const { events } = playMove("assist", {
      ally: { moveIds: ["protect", "snatch"] },
      at: CASTER_TILE,
    });

    expect(eventTypes(events)).toContain(BattleEventType.MoveCopyFailed);
  });
});
