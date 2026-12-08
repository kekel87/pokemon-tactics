import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(foeX: number, foeHp = 120) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["natures-madness"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: foeHp,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], {
    gridSize: 8,
    random: () => 0,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "natures-madness",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("natures-madness", () => {
  it("removes half of the foe's current HP at the maximum range (3 tiles)", () => {
    const { result, state } = fire(3);
    expect(result.success).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBe(60);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(3 + 1);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
