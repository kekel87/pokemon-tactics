import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { damageTo, playMove } from "../../testing";

const asleep = () => [{ type: StatusType.Asleep, remainingTurns: 3 }];

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Réveil Forcé (wake-up-slap)", () => {
  it("hits a sleeper twice as hard and wakes it", () => {
    const awake = playMove("wake-up-slap");
    const sleeping = playMove("wake-up-slap", { foe: { statusEffects: asleep() } });

    expect(damageTo(sleeping.events, "foe")).toBeGreaterThan(1.7 * damageTo(awake.events, "foe"));
    expect(sleeping.foe.statusEffects).toEqual([]);
  });

  it.each([300, 10])("does not wake a target hidden behind its Clone (%i HP)", (substituteHp) => {
    const { foe } = playMove("wake-up-slap", { foe: { statusEffects: asleep(), substituteHp } });

    expect(foe.statusEffects).toHaveLength(1);
  });
});
