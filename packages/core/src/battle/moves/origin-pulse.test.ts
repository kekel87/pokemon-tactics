import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["origin-pulse"],

    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: foeY },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => random });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "origin-pulse",
    targetPosition: { x: 2, y: 2 },
  });
  return { result, state };
}

describe("origin-pulse", () => {
  it("hits a foe at the edge of the zone (2 tiles)", () => {
    expect(damageTo(fire(4, 2).result.events, "foe")).toBeGreaterThan(0);
  });

  it("hits a foe on the diagonal inside the radius", () => {
    expect(damageTo(fire(3, 3).result.events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe beyond the radius", () => {
    expect(damageTo(fire(5, 2).result.events, "foe")).toBe(0);
  });
});
