import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import {
  CASTER_TILE,
  eventTypes,
  playMove,
  selectableMoves,
  setupMove,
  volatile,
} from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Trou Noir (dark-void)", () => {
  it("puts foes around the user to sleep", () => {
    const { foe } = playMove("dark-void", { caster: { definitionId: "darkrai" }, at: CASTER_TILE });

    expect(foe.statusEffects.map((status) => status.type)).toContain(StatusType.Asleep);
  });

  it("is out of reach of anybody but Darkrai", () => {
    expect(selectableMoves(setupMove("dark-void"))).toEqual(new Set());
  });

  it("fizzles without bouncing when Métronome calls it for somebody else", () => {
    const { caster, foe, events } = playMove("metronome", {
      caster: {
        pendingCalledMove: { sourceMoveId: "metronome", calledMoveId: "dark-void", reveal: true },
      },
      foe: volatile(StatusType.MagicCoat, 1),
      at: CASTER_TILE,
    });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(eventTypes(events)).not.toContain(BattleEventType.MoveBounced);
    expect(caster.statusEffects).toEqual([]);
    expect(foe.statusEffects).toEqual([]);
  });
});
