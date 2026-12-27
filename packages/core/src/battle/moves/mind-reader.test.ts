import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(foeX: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["mind-reader"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => 0 });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "mind-reader",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("mind-reader", () => {
  it("locks the caster on a foe at the maximum range (4 tiles)", () => {
    const { result, state } = fire(4);
    expect(result.success).toBe(true);
    expect(state.pokemon.get("attacker")?.volatileStatuses.map((v) => v.type)).toContain(
      StatusType.LockedOn,
    );
  });

  it("does not lock the foe", () => {
    const { state } = fire(2);
    expect(state.pokemon.get("foe")?.volatileStatuses).toHaveLength(0);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(5);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it.each(["blizzard", "sheer-cold"])("carries every foe %s reaches, then wears off", (moveId) => {
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 0 },
      moveIds: [moveId],
      volatileStatuses: [{ type: StatusType.LockedOn, remainingTurns: 1 }],
    });
    const foes = [1, 2, 3].map((x) =>
      MockPokemon.fresh(MockPokemon.base, {
        id: `foe-${x}`,
        playerId: PlayerId.Player2,
        position: { x, y: 2 },
      }),
    );
    const { engine } = buildMoveTestEngine([attacker, ...foes], { random: () => 0.99 });
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId,
      targetPosition: { x: 2, y: 1 },
    });

    expect(events.filter(({ type }) => type === BattleEventType.MoveMissed)).toEqual([]);
    expect(attacker.volatileStatuses).toEqual([]);
  });
});
