import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { MockPokemon, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Lame Tachyonique (tachyon-cutter)", () => {
  it("cuts twice, and never misses", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999);
    const { events } = playMove("tachyon-cutter", {
      foe: { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 6 } },
    });
    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.MultiHitComplete, totalHits: 2 }),
    );
  });

  it("reaches the foe with the second cut once the first broke its Clone", () => {
    const { foe } = playMove("tachyon-cutter", { foe: { substituteHp: 1 } });
    expect(foe.substituteHp).toBeUndefined();
    expect(foe.currentHp).toBeLessThan(400);
  });
});
