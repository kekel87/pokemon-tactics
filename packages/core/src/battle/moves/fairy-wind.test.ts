import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, attackerHp = 100) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["fairy-wind"],
    currentHp: attackerHp,
    maxHp: 100,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: foeY },
    currentHp: 500,
    maxHp: 500,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => 0.5 });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "fairy-wind",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("fairy-wind", () => {
  it("hits a foe adjacent in the cone", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("hits a foe at the far end of the cone (3 tiles)", () => {
    expect(damageTo(fire(3).result.events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe beyond the cone range", () => {
    expect(damageTo(fire(4).result.events, "foe")).toBe(0);
  });

  it("does not hit a foe off the cone axis", () => {
    expect(damageTo(fire(0, 4).result.events, "foe")).toBe(0);
  });
});
