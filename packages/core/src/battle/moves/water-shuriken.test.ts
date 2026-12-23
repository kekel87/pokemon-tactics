import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function hitsOf(abilityId?: string): number | undefined {
  const { events } = playMove("water-shuriken", {
    at: { x: 5, y: 2 },
    foe: { position: { x: 5, y: 2 } },
    caster: { abilityId },
  });
  const tally = events.find((event) => event.type === BattleEventType.MultiHitComplete);
  return tally?.type === BattleEventType.MultiHitComplete ? tally.totalHits : undefined;
}

describe("Sheauriken (water-shuriken)", () => {
  it("hits two to five times from afar", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(hitsOf()).toBe(2);
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    expect(hitsOf()).toBe(5);
  });

  it("always hits five times with Multi-Coups", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(hitsOf("skill-link")).toBe(5);
  });
});
