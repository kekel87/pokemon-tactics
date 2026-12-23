import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { endTurnsUntil, foreseenDamage, playMove, selectableMoves } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = { x: 4, y: 2 };

describe("Lune Rouge (blood-moon)", () => {
  it("bursts on the foe and its neighbours", () => {
    const battle = playMove("blood-moon", {
      at,
      foe: { position: at },
      ally: { position: { x: 4, y: 3 } },
    });
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.ally().currentHp).toBeLessThan(400);
  });

  it("is sealed on the next turn, and comes back after it", () => {
    const battle = playMove("blood-moon", {
      at,
      foe: { position: at },
      caster: { moveIds: ["blood-moon", "growl"] },
    });
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["growl"]));
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["blood-moon", "growl"]));
  });
});
