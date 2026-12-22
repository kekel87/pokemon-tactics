import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { endTurnsUntil, eventTypes, MockPokemon, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("À la Queue (quash)", () => {
  it("sends the target behind everybody else, once", () => {
    const fast = { baseStats: { ...MockPokemon.base.baseStats, speed: 200 } };
    const battle = playMove("quash", { ally: {}, foe: fast });
    const actors = endTurnsUntil(battle, "foe");

    expect(new Set(actors)).toEqual(new Set(["caster", "ally"]));
  });

  it("fails on a target that hasn't played since", () => {
    const { events } = playMove("quash", { foe: { quashedAtAction: 5, lastActedAtAction: 4 } });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
  });
});
