import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Représailles (payback)", () => {
  it("doubles its power on a target that acted since the user's last action", () => {
    const idle = playMove("payback", {
      foe: { lastActedAtAction: 1 },
      caster: { lastActedAtAction: 2 },
    });
    const acted = playMove("payback", {
      foe: { lastActedAtAction: 3 },
      caster: { lastActedAtAction: 2 },
    });

    const ratio = damageTo(acted.events, "foe") / damageTo(idle.events, "foe");
    expect(ratio).toBeGreaterThan(1.7);
    expect(ratio).toBeLessThan(2.2);
  });
});
