import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Rayon Simple (simple-beam)", () => {
  it("turns the target's ability into Simple", () => {
    const { foe } = playMove("simple-beam", { foe: { abilityId: "pressure" } });

    expect(foe.abilityIdOverride).toBe("simple");
  });

  it("leaves Absentéisme alone", () => {
    const { foe } = playMove("simple-beam", { foe: { abilityId: "truant" } });

    expect(foe.abilityIdOverride).toBeUndefined();
  });
});
