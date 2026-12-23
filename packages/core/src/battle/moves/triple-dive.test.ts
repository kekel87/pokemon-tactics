import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Triple Plongeon (triple-dive)", () => {
  it("strikes three times on a single accuracy roll", () => {
    expect(playMove("triple-dive").events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.MultiHitComplete, totalHits: 3 }),
    );
    vi.spyOn(Math, "random").mockReturnValue(0.97);
    expect(damageTo(playMove("triple-dive").events, "foe")).toBe(0);
  });

  it("stings its user each time on Peau Dure", () => {
    const { caster } = playMove("triple-dive", { foe: { abilityId: "rough-skin" } });
    expect(caster.currentHp).toBe(400 - 3 * 50);
  });
});
