import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, roll: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["sacred-fire"],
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
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => roll });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "sacred-fire",
    targetPosition: { x: foeX, y: 0 },
  });
  return { result, state };
}

describe("sacred-fire", () => {
  it("hits a foe at range 2 (no dash, the caster stays put)", () => {
    const { result, state } = fire(2, 0);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 0, y: 0 });
  });

  it("burns the target on a lucky 50% roll", () => {
    const { state } = fire(2, 0);
    expect(state.pokemon.get("foe")?.statusEffects.map((s) => s.type)).toContain(StatusType.Burned);
  });

  it("does not burn the target on an unlucky roll", () => {
    const { result, state } = fire(2, 0.9);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe")?.statusEffects).toHaveLength(0);
  });

  it("cannot target a foe at distance 3", () => {
    const { result } = fire(3, 0);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
