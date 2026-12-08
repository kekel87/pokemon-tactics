import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function cast(currentHp: number) {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["milk-drink"],
    currentHp,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 4 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([user, foe]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "milk-drink",
    targetPosition: user.position,
  });
  return { result, state };
}

describe("milk-drink", () => {
  it("heals 50% of max HP on self", () => {
    const { result, state } = cast(50);
    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.HpRestored);
    expect(state.pokemon.get("user")?.currentHp).toBe(150);
  });

  it("does not heal above max HP", () => {
    expect(cast(190).state.pokemon.get("user")?.currentHp).toBe(200);
  });
});
