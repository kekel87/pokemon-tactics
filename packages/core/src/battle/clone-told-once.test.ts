import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { ALLY_TILE, playMove } from "../testing";
import { ProtectionReason } from "../types/battle-event";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const CLONED = { substituteHp: 50 };

describe("a Clone in the way of several effects", () => {
  it.each([
    ["Chatouille, two drops", "tickle", { foe: CLONED }],
    ["Vantardise, a boost and confusion", "swagger", { foe: CLONED }],
    ["Nappage, two boosts for an ally", "decorate", { ally: CLONED, at: ALLY_TILE }],
  ])("is told once for %s", (_name, moveId, options) => {
    const { events } = playMove(moveId, options);
    const told = events.filter(
      (event) =>
        (event.type === BattleEventType.StatChangeBlocked ||
          event.type === BattleEventType.StatusBlocked) &&
        event.reason === ProtectionReason.Substitute,
    );
    expect(told).toHaveLength(1);
  });
});
