import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { endTurnsUntil, FOE_TILE, setupMove } from "../testing";

describe("verrou d'une capacité qui se répète (plan 327)", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Casts once, then lets its own turns go by without casting: how many until it is free. */
  function turnsUntilFree(moveId: string) {
    const battle = setupMove(moveId, { caster: { maxHp: 4000, currentHp: 4000 } });
    const caster = battle.state.pokemon.get("caster");
    if (caster === undefined) {
      throw new Error("no caster");
    }
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });
    expect(caster.lockInMoveId).toBe(moveId);
    let turns = 0;
    endTurnsUntil(battle, "caster");
    while (caster.lockInMoveId !== undefined && turns < 10) {
      endTurnsUntil(battle, "caster");
      turns++;
    }
    return { caster, turns };
  }

  it("Brouhaha tombe après trois tours, même sans la relancer", () => {
    const { caster, turns } = turnsUntilFree("uproar");
    expect(turns).toBe(2);
    expect(caster.volatileStatuses).toEqual([]);
  });

  it.each(["outrage", "thrash", "petal-dance", "raging-fury"])(
    "%s s'arrête aussi, et rend confus",
    (moveId) => {
      vi.spyOn(Math, "random").mockReturnValue(0.5);
      const { caster, turns } = turnsUntilFree(moveId);
      expect(turns).toBe(2);
      expect(caster.volatileStatuses.map(({ type }) => type)).toContain(StatusType.Confused);
    },
  );

  it("un tour où la capacité part ne compte qu'une fois", () => {
    const battle = setupMove("uproar", { foe: { maxHp: 4000, currentHp: 4000 } });
    const caster = battle.state.pokemon.get("caster");
    const remaining: (number | undefined)[] = [];
    for (let turn = 0; turn < 3; turn++) {
      battle.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "uproar",
        targetPosition: FOE_TILE,
      });
      endTurnsUntil(battle, "caster");
      remaining.push(caster?.lockInTurnsRemaining);
    }
    expect(remaining).toEqual([2, 1, undefined]);
  });
});
