import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { StatusType } from "../../enums/status-type";
import { damageTo, endTurnsUntil, foreseenDamage, playMove, selectableMoves } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Feu Glacé (ice-burn)", () => {
  it("winds up for a turn, holds its user to it, then strikes", () => {
    const battle = playMove("ice-burn", { caster: { moveIds: ["ice-burn", "growl"] } });
    expect(damageTo(battle.events, "foe")).toBe(0);
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["ice-burn"]));
  });

  it("burns three times out of ten", () => {
    const herb = { heldItemId: HeldItemId.PowerHerb };
    const statusAt = (roll: number) => {
      vi.spyOn(Math, "random").mockReturnValue(roll);
      return playMove("ice-burn", { caster: herb }).foe.statusEffects[0]?.type;
    };
    expect(statusAt(0.29)).toBe(StatusType.Burned);
    expect(statusAt(0.31)).toBeUndefined();
  });

  it("reaches four tiles away, as foreseen", () => {
    const at = { x: 5, y: 1 };
    const battle = playMove("ice-burn", {
      at,
      caster: { heldItemId: HeldItemId.PowerHerb },
      foe: { position: at },
    });
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
  });
});
