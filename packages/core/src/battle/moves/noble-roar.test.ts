import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["noble-roar"],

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
    moveId: "noble-roar",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("noble-roar", () => {
  it("lowers Attack and Special Attack of a foe in the cone", () => {
    const { state } = fire(2);
    const stages = state.pokemon.get("foe")?.statStages;
    expect(stages?.[StatName.Attack]).toBe(-1);
    expect(stages?.[StatName.SpAttack]).toBe(-1);
  });

  it("does not affect a foe beyond the cone range", () => {
    const { state } = fire(4);
    expect(state.pokemon.get("foe")?.statStages[StatName.Attack]).toBe(0);
  });

  it("does not affect a foe off the cone axis", () => {
    const { state } = fire(0, 5);
    expect(state.pokemon.get("foe")?.statStages[StatName.SpAttack]).toBe(0);
  });
});
