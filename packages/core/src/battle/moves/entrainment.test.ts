import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { eventTypes, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Ten-Danse (entrainment)", () => {
  it("gives the user's ability to the target", () => {
    const { foe } = playMove("entrainment", {
      caster: { abilityId: "pressure" },
      foe: { abilityId: "levitate" },
    });

    expect(foe.abilityIdOverride).toBe("pressure");
  });

  it.each([
    ["the user has Absentéisme", "truant", "levitate"],
    ["the target has Absentéisme", "pressure", "truant"],
    ["the target can't lose its ability", "pressure", "multitype"],
  ])("fails when %s", (_reason, casterAbility, foeAbility) => {
    const { foe, events } = playMove("entrainment", {
      caster: { abilityId: casterAbility },
      foe: { abilityId: foeAbility },
    });

    expect(foe.abilityIdOverride).toBeUndefined();
    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
  });
});
