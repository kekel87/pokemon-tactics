import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire() {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["fleur-cannon"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foes = [2, 5, 6].map((x, index) =>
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
    random: () => 0,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "fleur-cannon",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("fleur-cannon", () => {
  it("hits every foe along the line up to its length (5 tiles)", () => {
    const { result } = fire();
    expect(damageTo(result.events, "foe-2")).toBeGreaterThan(0);
    expect(damageTo(result.events, "foe-5")).toBeGreaterThan(0);
  });

  it("spares a foe past the end of the line", () => {
    expect(damageTo(fire().result.events, "foe-6")).toBe(0);
  });

  it("lowers the user's Special Attack by two stages", () => {
    expect(fire().state.pokemon.get("user")?.statStages[StatName.SpAttack]).toBe(-2);
  });
});
