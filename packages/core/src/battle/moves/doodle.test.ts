import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { eventTypes, playMove } from "../../testing";
import { effectiveAbilityId } from "../effective-ability";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const foe = { abilityId: "speed-boost" };

describe("Décalquage (doodle)", () => {
  it("gives the target's ability to its user and to an ally within two tiles", () => {
    const near = playMove("doodle", { foe, ally: { abilityId: "blaze" } });
    expect(effectiveAbilityId(near.caster)).toBe("speed-boost");
    expect(effectiveAbilityId(near.ally())).toBe("speed-boost");
    expect(effectiveAbilityId(near.foe)).toBe("speed-boost");

    const far = playMove("doodle", { foe, ally: { abilityId: "blaze", position: { x: 2, y: 5 } } });
    expect(effectiveAbilityId(far.ally())).toBe("blaze");
  });

  it("still serves the ally when its user already has the ability", () => {
    const { ally } = playMove("doodle", { foe, caster: foe, ally: { abilityId: "blaze" } });
    expect(effectiveAbilityId(ally())).toBe("speed-boost");
  });

  it("goes past Abri, not past a Clone", () => {
    const shielded = playMove("doodle", {
      foe: { ...foe, activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });
    expect(effectiveAbilityId(shielded.caster)).toBe("speed-boost");
    const { caster } = playMove("doodle", { foe: { ...foe, substituteHp: 100 } });
    expect(effectiveAbilityId(caster)).not.toBe("speed-boost");
  });

  it("fails on an ability that can't be copied, or that all have already", () => {
    for (const options of [{ foe: { abilityId: "wonder-guard" } }, { foe, caster: foe }]) {
      expect(eventTypes(playMove("doodle", options).events)).toContain(BattleEventType.MoveFailed);
    }
  });
});
