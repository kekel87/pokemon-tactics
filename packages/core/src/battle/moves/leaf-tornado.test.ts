import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["leaf-tornado"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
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
    moveId: "leaf-tornado",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("leaf-tornado", () => {
  it("hits a foe at the maximum range (3 tiles)", () => {
    expect(damageTo(fire(3).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(4);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("lowers the foe's Accuracy by 1 on a lucky 50% roll", () => {
    const { state } = fire(2, 0);
    expect(state.pokemon.get("foe")?.statStages[StatName.Accuracy]).toBe(-1);
  });

  it("leaves the foe's Accuracy alone on an unlucky roll (accuracy still hits)", () => {
    const { result, state } = fire(2, 0.8);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe")?.statStages[StatName.Accuracy]).toBe(0);
  });
});
