import { afterEach, describe, expect, it, vi } from "vitest";
import { playMove } from "../testing";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";

afterEach(() => {
  vi.restoreAllMocks();
});

function damageOn(moveId: string, state?: SemiInvulnerableState, roll = 0.5): number {
  vi.spyOn(Math, "random").mockReturnValue(roll);
  const { foe } = playMove(moveId, { foe: { semiInvulnerableState: state } });
  return foe.maxHp - foe.currentHp;
}

const { Flying, Burrowing, Diving, Vanished } = SemiInvulnerableState;

describe("attacking a semi-invulnerable Pokémon", () => {
  it.each([
    [Flying, ["earthquake", "surf", "tackle"]],
    [Burrowing, ["gust", "surf", "thunder"]],
    [Diving, ["earthquake", "gust", "thunder"]],
    [Vanished, ["earthquake", "gust", "surf", "thunder"]],
  ])("misses a %s target with a move that cannot reach it", (state, moves) => {
    for (const moveId of moves) {
      expect(damageOn(moveId, state), moveId).toBe(0);
    }
  });

  it.each([
    [Flying, "thunder"],
    [Flying, "hurricane"],
    [Flying, "smack-down"],
    [Burrowing, "fissure"],
  ])("reaches a %s target with %s", (state, moveId) => {
    // 0 passes the accuracy roll of Fissure as well.
    expect(damageOn(moveId, state, 0)).toBeGreaterThan(0);
  });

  it.each([
    [Flying, "gust"],
    [Flying, "twister"],
    [Burrowing, "earthquake"],
    [Burrowing, "magnitude"],
    [Diving, "surf"],
    [Diving, "whirlpool"],
  ])("doubles the damage on a %s target hit by %s", (state, moveId) => {
    const normal = damageOn(moveId);
    const doubled = damageOn(moveId, state);

    expect(doubled).toBeGreaterThanOrEqual(normal * 2 - 1);
    expect(doubled).toBeLessThanOrEqual(normal * 2 + 1);
  });

  it.each(["hurricane", "thunder"])("does not double %s against a flying target", (moveId) => {
    expect(damageOn(moveId, Flying)).toBe(damageOn(moveId));
  });

  it.each(["caster", "foe"])("never misses when the %s has Annule Garde", (holder) => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const noGuard = { abilityId: "no-guard" };
    const { foe } = playMove("tackle", {
      caster: holder === "caster" ? noGuard : {},
      foe: { semiInvulnerableState: Flying, ...(holder === "foe" ? noGuard : {}) },
    });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
  });
});
