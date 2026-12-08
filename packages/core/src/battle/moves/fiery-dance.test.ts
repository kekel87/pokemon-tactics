import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(random = 0) {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["fiery-dance"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const near = MockPokemon.fresh(MockPokemon.base, {
    id: "near",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const far = MockPokemon.fresh(MockPokemon.base, {
    id: "far",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 9 },
  });
  const { engine, state } = buildMoveTestEngine([user, near, far], { random: () => random });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "fiery-dance",
    targetPosition: { x: 2, y: 2 },
  });
  return { result, state };
}

describe("fiery-dance", () => {
  it("hits an adjacent foe", () => {
    expect(damageTo(fire().result.events, "near")).toBeGreaterThan(0);
  });

  it("spares a foe two tiles away", () => {
    expect(damageTo(fire().result.events, "far")).toBe(0);
  });

  it("raises the user's Special Attack on a lucky 50% roll", () => {
    expect(fire(0).state.pokemon.get("user")?.statStages[StatName.SpAttack]).toBe(1);
  });

  it("leaves the user's Special Attack alone on an unlucky roll", () => {
    const { result, state } = fire(0.8);
    expect(damageTo(result.events, "near")).toBeGreaterThan(0);
    expect(state.pokemon.get("user")?.statStages[StatName.SpAttack]).toBe(0);
  });
});
