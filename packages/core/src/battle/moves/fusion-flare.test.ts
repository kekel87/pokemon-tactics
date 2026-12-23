import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Flamme Croix (fusion-flare)", () => {
  it("doubles right after Éclair Croix only", () => {
    const { engine, state } = setupMove("fusion-flare");
    const forecast = () => engine.estimateDamage("caster", "fusion-flare", "foe")?.max ?? 0;
    const alone = forecast();
    state.lastLandedMoveId = "fusion-bolt";
    expect(forecast()).toBeGreaterThan(alone * 1.9);
    state.lastLandedMoveId = "fusion-flare";
    expect(forecast()).toBe(alone);
  });

  it("leaves nothing to double when it reaches nobody", () => {
    const { state } = playMove("fusion-flare", { foe: { abilityId: "flash-fire" } });

    expect(state.lastLandedMoveId).toBeUndefined();
  });

  it("thaws its user", () => {
    const frozen = { statusEffects: [{ type: StatusType.Frozen, remainingTurns: 2 }] };

    expect(playMove("fusion-flare", { caster: frozen }).caster.statusEffects).toEqual([]);
  });
});
