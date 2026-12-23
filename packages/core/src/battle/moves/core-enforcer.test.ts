import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { damageTo, eventTypes, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const caster = { lastActedAtAction: 5 };
const justActed = { abilityId: "static", lastActedAtAction: 8 };

describe("Sanction Suprême (core-enforcer)", () => {
  it("takes its ability from a foe that has acted since the user's last action", () => {
    const { events, foe } = playMove("core-enforcer", { caster, foe: justActed });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.abilitySuppressed).toBe(true);
    expect(eventTypes(events)).toContain(BattleEventType.AbilityChanged);
  });

  it("only wounds a foe that hasn't", () => {
    const { events, foe } = playMove("core-enforcer", {
      caster,
      foe: { ...justActed, lastActedAtAction: 3 },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.abilitySuppressed).toBeUndefined();
    expect(eventTypes(events)).not.toContain(BattleEventType.MoveFailed);
  });

  it("does it through a Clone, but not to an ability nothing can suppress", () => {
    const cloned = playMove("core-enforcer", { caster, foe: { ...justActed, substituteHp: 400 } });
    expect(cloned.foe.abilitySuppressed).toBe(true);

    const locked = playMove("core-enforcer", {
      caster,
      foe: { ...justActed, abilityId: "comatose" },
    });
    expect(locked.foe.abilitySuppressed).toBeUndefined();
  });
});
