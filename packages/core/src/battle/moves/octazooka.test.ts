import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, roll: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["octazooka"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 0 },
    currentHp: 500,
    maxHp: 500,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => roll });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "octazooka",
    targetPosition: { x: foeX, y: 0 },
  });
  return { result, state };
}

describe("octazooka", () => {
  it("hits a foe at range 3", () => {
    expect(damageTo(fire(3, 0).result.events, "foe")).toBeGreaterThan(0);
  });

  it("lowers the target's Accuracy by one stage on a lucky 50% roll", () => {
    expect(fire(2, 0).state.pokemon.get("foe")?.statStages[StatName.Accuracy]).toBe(-1);
  });

  it("leaves the target's Accuracy alone on an unlucky roll", () => {
    const { result, state } = fire(2, 0.8);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe")?.statStages[StatName.Accuracy]).toBe(0);
  });

  it("cannot target a foe at distance 4", () => {
    const { result } = fire(4, 0);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
