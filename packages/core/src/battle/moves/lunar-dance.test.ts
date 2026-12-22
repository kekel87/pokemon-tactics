import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import { ALLY_TILE, playMove } from "../../testing";

const paralyzed = () => ({ statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] });

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Danse Lune (lunar-dance)", () => {
  it("knocks the user out and fully heals the chosen ally", () => {
    const { caster, ally, events } = playMove("lunar-dance", {
      ally: { currentHp: 10, ...paralyzed() },
      at: ALLY_TILE,
    });

    expect(caster.currentHp).toBe(0);
    expect(ally().currentHp).toBe(400);
    expect(ally().statusEffects).toEqual([]);
    expect(events.map((event) => event.type)).toContain(BattleEventType.PokemonKo);
  });
});
