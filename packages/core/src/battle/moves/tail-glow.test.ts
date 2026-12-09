import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function setup() {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["tail-glow"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  return buildMoveTestEngine([user, foe]);
}

function cast(engine: ReturnType<typeof setup>["engine"]) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "user",
    moveId: "tail-glow",
    targetPosition: { x: 2, y: 2 },
  });
}

describe("tail-glow", () => {
  it("raises the user's Special Attack by 3 stages", () => {
    const { engine, state } = setup();
    expect(cast(engine).success).toBe(true);
    expect(state.pokemon.get("user")?.statStages[StatName.SpAttack]).toBe(3);
  });

  it("does not change the adjacent foe's stats", () => {
    const { engine, state } = setup();
    cast(engine);
    expect(state.pokemon.get("foe")?.statStages[StatName.SpAttack]).toBe(0);
  });
});
