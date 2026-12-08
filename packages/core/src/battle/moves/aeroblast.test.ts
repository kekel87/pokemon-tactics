import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(targetX: number, otherFoeXs: number[] = []) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["aeroblast"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foes = [targetX, ...otherFoeXs].map((x) =>
    MockPokemon.fresh(MockPokemon.base, {
      id: `foe-${x}`,
      playerId: PlayerId.Player2,
      position: { x, y: 0 },
      currentHp: 500,
      maxHp: 500,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    }),
  );
  const { engine } = buildMoveTestEngine([attacker, ...foes], { random: () => 0.5 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "aeroblast",
    targetPosition: { x: targetX, y: 0 },
  });
}

describe("aeroblast", () => {
  it("hits a single target at distance 4", () => {
    const result = fire(4);
    expect(result.success).toBe(true);
    expect(damageTo(result.events, "foe-4")).toBeGreaterThan(0);
  });

  it("refuses a target at distance 5", () => {
    expect(fire(5).success).toBe(false);
  });

  it("does not hit a second Pokemon behind the target", () => {
    const result = fire(3, [4]);
    expect(damageTo(result.events, "foe-3")).toBeGreaterThan(0);
    expect(damageTo(result.events, "foe-4")).toBe(0);
  });
});
