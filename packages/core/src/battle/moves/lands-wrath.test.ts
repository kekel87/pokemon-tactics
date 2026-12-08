import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(random = 0) {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 1, y: 2 },
    moveIds: ["lands-wrath"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const front = MockPokemon.fresh(MockPokemon.base, {
    id: "front",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const side = MockPokemon.fresh(MockPokemon.base, {
    id: "side",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 1 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 9 },
  });
  const far = MockPokemon.fresh(MockPokemon.base, {
    id: "far",
    playerId: PlayerId.Player2,
    position: { x: 5, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 8 },
  });
  const behind = MockPokemon.fresh(MockPokemon.base, {
    id: "behind",
    playerId: PlayerId.Player2,
    position: { x: 0, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 7 },
  });
  const { engine, state } = buildMoveTestEngine([user, front, side, far, behind], {
    gridSize: 8,
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "lands-wrath",
    targetPosition: { x: 2, y: 2 },
  });
  return { result, state };
}

describe("lands-wrath", () => {
  it("hits every foe inside the cone", () => {
    const { result } = fire();
    expect(damageTo(result.events, "front")).toBeGreaterThan(0);
    expect(damageTo(result.events, "side")).toBeGreaterThan(0);
  });

  it("spares a foe beyond the cone range", () => {
    expect(damageTo(fire().result.events, "far")).toBe(0);
  });

  it("spares a foe behind the user", () => {
    expect(damageTo(fire().result.events, "behind")).toBe(0);
  });
});
