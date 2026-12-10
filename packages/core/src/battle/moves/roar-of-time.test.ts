import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["roar-of-time"],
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
    moveId: "roar-of-time",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("roar-of-time", () => {
  it("hits a foe at the end of the line (5 tiles)", () => {
    expect(damageTo(fire(5).result.events, "foe")).toBeGreaterThan(0);
  });

  it("does not reach a foe beyond the line", () => {
    expect(damageTo(fire(6).result.events, "foe")).toBe(0);
  });

  it("leaves the caster recharging after the hit", () => {
    const { state } = fire(1);
    expect(state.pokemon.get("attacker")?.recharging).toBe(true);
  });
});
