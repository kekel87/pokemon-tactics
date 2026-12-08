import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(random = 0) {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["blue-flare"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foes = [2, 4, 5].map((x, index) =>
    MockPokemon.fresh(MockPokemon.base, {
      id: `foe-${x}`,
      playerId: PlayerId.Player2,
      position: { x, y: 2 },
      currentHp: 900,
      maxHp: 900,
      derivedStats: { movement: 3, jump: 1, initiative: 10 - index },
    }),
  );
  const { engine, state } = buildMoveTestEngine([user, ...foes], {
    gridSize: 8,
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "blue-flare",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("blue-flare", () => {
  it("hits every foe along the line up to its length (4 tiles)", () => {
    const { result } = fire();
    expect(damageTo(result.events, "foe-2")).toBeGreaterThan(0);
    expect(damageTo(result.events, "foe-4")).toBeGreaterThan(0);
  });

  it("spares a foe past the end of the line", () => {
    expect(damageTo(fire().result.events, "foe-5")).toBe(0);
  });

  it("burns a foe on a lucky 20% roll", () => {
    expect(fire(0).state.pokemon.get("foe-2")?.statusEffects).toContainEqual(
      expect.objectContaining({ type: StatusType.Burned }),
    );
  });

  it("does not burn on an unlucky roll", () => {
    const { result, state } = fire(0.5);
    expect(damageTo(result.events, "foe-2")).toBeGreaterThan(0);
    expect(state.pokemon.get("foe-2")?.statusEffects).toHaveLength(0);
  });
});
