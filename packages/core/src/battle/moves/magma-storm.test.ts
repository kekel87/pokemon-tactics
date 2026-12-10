import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["magma-storm"],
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
    moveId: "magma-storm",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("magma-storm", () => {
  it("hits a foe at the maximum range (3 tiles)", () => {
    expect(damageTo(fire(3).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(4);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("traps the foe for 1/8 of its HP per turn", () => {
    const { state } = fire(3, 0);
    const trapped = state.pokemon
      .get("foe")
      ?.volatileStatuses.find((v) => v.type === StatusType.Trapped);
    expect(trapped).toBeDefined();
    expect(trapped?.damagePerTurn).toBe(0.125);
  });
});
