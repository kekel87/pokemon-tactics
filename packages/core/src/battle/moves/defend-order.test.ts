import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["defend-order"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 5, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], {
    gridSize: 8,
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "defend-order",
    targetPosition: { x: 0, y: 2 },
  });
  return { result, state };
}

describe("defend-order", () => {
  it("raises Defense and Special Defense by 1 each", () => {
    const { result, state } = fire();
    expect(result.success).toBe(true);
    expect(state.pokemon.get("attacker")?.statStages[StatName.Defense]).toBe(1);
    expect(state.pokemon.get("attacker")?.statStages[StatName.SpDefense]).toBe(1);
  });

  it("leaves Attack alone and does not buff the foe", () => {
    const { state } = fire();
    expect(state.pokemon.get("attacker")?.statStages[StatName.Attack]).toBe(0);
    expect(state.pokemon.get("foe")?.statStages[StatName.Defense]).toBe(0);
  });
});
