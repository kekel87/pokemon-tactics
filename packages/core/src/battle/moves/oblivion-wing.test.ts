import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";

import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["oblivion-wing"],
    currentHp: 100,
    maxHp: 200,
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
    moveId: "oblivion-wing",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("oblivion-wing", () => {
  it("hits a foe at the maximum range (4 tiles)", () => {
    expect(damageTo(fire(4).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(4 + 1);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("heals the attacker by three quarters of the damage dealt", () => {
    const { result, state } = fire(1);
    const dealt = damageTo(result.events, "foe");
    expect(dealt).toBeGreaterThan(1);
    expect(state.pokemon.get("attacker")?.currentHp).toBe(100 + Math.floor(dealt * 0.75));
  });
});
