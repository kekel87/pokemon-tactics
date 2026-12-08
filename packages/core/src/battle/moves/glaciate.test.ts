import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(random = 0) {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["glaciate"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const front = MockPokemon.fresh(MockPokemon.base, {
    id: "front",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const side = MockPokemon.fresh(MockPokemon.base, {
    id: "side",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 1 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 9 },
  });
  const behind = MockPokemon.fresh(MockPokemon.base, {
    id: "behind",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 8 },
  });
  const { engine, state } = buildMoveTestEngine([user, front, side, behind], {
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "glaciate",
    targetPosition: { x: 3, y: 2 },
  });
  return { result, state };
}

describe("glaciate", () => {
  it("hits every foe inside the cone", () => {
    const { result } = fire();
    expect(damageTo(result.events, "front")).toBeGreaterThan(0);
    expect(damageTo(result.events, "side")).toBeGreaterThan(0);
  });

  it("spares a foe behind the user", () => {
    expect(damageTo(fire().result.events, "behind")).toBe(0);
  });

  it("lowers the Speed of every foe in the cone, with no roll needed", () => {
    const { state } = fire(0.9);
    expect(state.pokemon.get("front")?.statStages[StatName.Speed]).toBe(-1);
    expect(state.pokemon.get("side")?.statStages[StatName.Speed]).toBe(-1);
  });
});
