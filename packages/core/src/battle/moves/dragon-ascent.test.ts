import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(landingX: number, foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["dragon-ascent"],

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
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => random });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "dragon-ascent",
    targetPosition: { x: landingX, y: 2 },
  });
  return { result, state };
}

describe("dragon-ascent", () => {
  it("flies to a free tile four tiles away in one turn and hits the adjacent foe", () => {
    const { result, state } = fire(4, 5);
    expect(result.success).toBe(true);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 4, y: 2 });
  });

  it("lowers the caster's Defense and Special Defense by one stage", () => {
    const { state } = fire(2, 3);
    const stages = state.pokemon.get("attacker")?.statStages;
    expect(stages?.[StatName.Defense]).toBe(-1);
    expect(stages?.[StatName.SpDefense]).toBe(-1);
  });

  it("cannot land beyond four tiles", () => {
    const { result, state } = fire(5, 6);
    expect(result.success).toBe(false);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 0, y: 2 });
  });
});
