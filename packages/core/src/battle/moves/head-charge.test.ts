import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";

import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(targetX: number, targetY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["head-charge"],
    currentHp: 400,
    maxHp: 400,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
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
    moveId: "head-charge",
    targetPosition: { x: targetX, y: targetY },
  });
  return { result, state };
}

describe("head-charge", () => {
  it("dashes up to the foe at the maximum distance (3 tiles) and hits it", () => {
    const { result, state } = fire(3);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 2, y: 2 });
  });

  it("dashes into empty space without hitting anyone", () => {
    const { result, state } = fire(0, 5);
    expect(result.success).toBe(true);
    expect(damageTo(result.events, "foe")).toBe(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 0, y: 5 });
  });

  it("hurts the attacker by a quarter of the damage dealt", () => {
    const { result } = fire(3);
    const dealt = damageTo(result.events, "foe");
    expect(dealt).toBeGreaterThan(3);
    expect(damageTo(result.events, "attacker")).toBe(Math.max(1, Math.floor(dealt / 4)));
  });
});
