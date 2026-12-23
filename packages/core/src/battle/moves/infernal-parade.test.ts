import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const asleep = { statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }] };

describe("Cortège Funèbre (infernal-parade)", () => {
  it("strikes twice as hard on a foe with a status, as foreseen", () => {
    const usual = foreseenDamage(playMove("infernal-parade"));
    const doubled = foreseenDamage(playMove("infernal-parade", { foe: asleep }));
    expect(doubled / usual).toBeCloseTo(2, 0);
  });

  it("takes Hypersommeil for a sleeper", () => {
    const drowsing = playMove("infernal-parade", { foe: { abilityId: "comatose" } });
    expect(foreseenDamage(drowsing)).toBe(
      foreseenDamage(playMove("infernal-parade", { foe: asleep })),
    );
  });

  it("burns three times out of ten", () => {
    expect(playMove("infernal-parade").foe.statusEffects).toEqual([]);
    vi.spyOn(Math, "random").mockReturnValue(0.29);
    expect(playMove("infernal-parade").foe.statusEffects[0]?.type).toBe(StatusType.Burned);
  });
});
