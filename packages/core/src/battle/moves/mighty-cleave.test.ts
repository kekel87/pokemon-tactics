import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Lame Puissante (mighty-cleave)", () => {
  it("goes through Abri, which stays up", () => {
    const { events, foe } = playMove("mighty-cleave", {
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.activeDefense?.kind).toBe(DefensiveKind.Protect);
  });
});
