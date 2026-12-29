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

describe("a blow that breaks a Clone", () => {
  const WORN = { substituteHp: 1, currentHp: 4000, maxHp: 4000 };

  it.each([
    ["Morsure flinches nobody", "bite"],
    ["Tonnerre paralyses nobody", "thunderbolt"],
    ["Mâchouille lowers nothing", "crunch"],
  ])("adds nothing: %s", (_name, moveId) => {
    const { foe } = playMove(moveId, { foe: WORN });
    expect(foe.substituteHp).toBeUndefined();
    expect(foe.volatileStatuses).toEqual([]);
    expect(foe.statusEffects).toEqual([]);
    expect(foe.statStages.defense).toBe(0);
  });

  it("lets the next hits of the same attack bring their effect", () => {
    const { foe } = playMove("twineedle", { foe: WORN });
    expect(foe.currentHp).toBeLessThan(4000);
    expect(foe.statusEffects).toHaveLength(1);
  });

  it("still gives its user what the attack brings", () => {
    const { caster } = playMove("power-up-punch", { foe: WORN });
    expect(caster.statStages.attack).toBe(1);
  });
});
