import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** A teammate of the foe, right behind it. */
const beside = { playerId: PlayerId.Player2, position: { x: 4, y: 2 } };

describe("Rebondifeu (flame-burst)", () => {
  it("costs 1/16 of its HP to the target's teammate beside it", () => {
    const { events, ally } = playMove("flame-burst", { ally: beside });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(ally().currentHp).toBe(375);
  });

  it("spares a teammate two tiles away, Garde Magik and the user's own camp", () => {
    for (const ally of [
      { ...beside, position: { x: 5, y: 2 } },
      { ...beside, abilityId: "magic-guard" },
      { position: { x: 3, y: 3 } },
    ]) {
      expect(playMove("flame-burst", { ally }).ally().currentHp).toBe(400);
    }
  });

  it("splashes through a Clone, never through Abri", () => {
    const behindClone = playMove("flame-burst", { foe: { substituteHp: 100 }, ally: beside });
    expect(behindClone.ally().currentHp).toBe(375);

    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const stopped = playMove("flame-burst", { foe: { activeDefense }, ally: beside });
    expect(stopped.ally().currentHp).toBe(400);
  });

  it("can knock the teammate out", () => {
    const { ally } = playMove("flame-burst", { ally: { ...beside, currentHp: 10 } });

    expect(ally().currentHp).toBe(0);
  });
});
