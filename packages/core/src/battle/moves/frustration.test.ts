import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["frustration"],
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
  const { engine } = buildMoveTestEngine([attacker, foe], { random: () => 0.5 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "frustration",
    targetPosition: { x: foeX, y: 0 },
  });
}

describe("frustration", () => {
  it("has a fixed power of 102 (no happiness in the game)", () => {
    const move = loadData().moves.find((candidate) => candidate.id === "frustration");
    expect(move?.power).toBe(102);
  });

  it("deals damage to an adjacent foe", () => {
    expect(damageTo(fire(1).events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe at distance 2", () => {
    const result = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
