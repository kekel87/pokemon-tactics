import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["headlong-rush"],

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
    moveId: "headlong-rush",
    targetPosition: { x: foeX, y: foeY },
  });
  return { result, state };
}

describe("headlong-rush", () => {
  it("hits a foe at the dash limit and lands adjacent to it", () => {
    const { result, state } = fire(3);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 2, y: 2 });
  });

  it("lowers the caster's Defense and Special Defense by one stage", () => {
    const { state } = fire(2);
    const stages = state.pokemon.get("attacker")?.statStages;
    expect(stages?.[StatName.Defense]).toBe(-1);
    expect(stages?.[StatName.SpDefense]).toBe(-1);
  });

  it("does not reach a foe beyond the dash range", () => {
    const { result, state } = fire(4);
    expect(damageTo(result.events, "foe")).toBe(0);
    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 3, y: 2 });
  });
});
