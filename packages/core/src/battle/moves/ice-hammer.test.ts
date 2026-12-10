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
    moveIds: ["ice-hammer"],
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
    moveId: "ice-hammer",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("ice-hammer", () => {
  it("hits an adjacent foe", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond melee range", () => {
    const { result } = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("lowers the caster's Speed by 1", () => {
    const { state } = fire(1);
    expect(state.pokemon.get("attacker")?.statStages[StatName.Speed]).toBe(-1);
    expect(state.pokemon.get("foe")?.statStages[StatName.Speed]).toBe(0);
  });
});
