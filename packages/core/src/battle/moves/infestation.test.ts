import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["infestation"],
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
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => 0.5 });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "infestation",
    targetPosition: { x: foeX, y: 0 },
  });
  return { result, state };
}

describe("infestation", () => {
  it("damages and traps a foe at range 2 with a 1/8 per-turn drain", () => {
    const { result, state } = fire(2);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    const trapped = state.pokemon
      .get("foe")
      ?.volatileStatuses.find((status) => status.type === StatusType.Trapped);
    expect(trapped?.damagePerTurn).toBe(0.125);
  });

  it("cannot target a foe at distance 3", () => {
    const { result } = fire(3);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
