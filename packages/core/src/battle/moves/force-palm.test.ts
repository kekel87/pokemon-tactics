import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["force-palm"],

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
    moveId: "force-palm",
    targetPosition: { x: foeX, y: foeY },
  });
  return { result, state };
}

describe("force-palm", () => {
  it("hits an adjacent foe", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe at distance 2", () => {
    const { result } = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("paralyzes the foe on a lucky 30% roll", () => {
    const { state } = fire(1, 2, 0);
    expect(state.pokemon.get("foe")?.statusEffects.map((s) => s.type)).toContain(
      StatusType.Paralyzed,
    );
  });

  it("leaves the foe healthy on an unlucky roll", () => {
    const { state } = fire(1, 2, 0.99);
    expect(state.pokemon.get("foe")?.statusEffects).toHaveLength(0);
  });
});
