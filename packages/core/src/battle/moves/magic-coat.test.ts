import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, endTurnsUntil, eventTypes, playMove, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Reflet Magik (magic-coat)", () => {
  it("sends a status move back to its caster", () => {
    const { caster, foe, events } = playMove("growl", { foe: volatile(StatusType.MagicCoat, 1) });

    expect(foe.statStages[StatName.Attack]).toBe(0);
    expect(caster.statStages[StatName.Attack]).toBe(-1);
    expect(eventTypes(events)).toContain(BattleEventType.MoveBounced);
  });

  it("lasts until its user's next turn", () => {
    const battle = playMove("magic-coat", { at: CASTER_TILE });
    expect(battle.caster.volatileStatuses).toHaveLength(1);
    endTurnsUntil(battle, "caster");
    expect(battle.caster.volatileStatuses).toEqual([]);
  });
});
