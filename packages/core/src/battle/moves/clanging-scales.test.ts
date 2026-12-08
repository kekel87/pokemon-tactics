import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire() {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["clanging-scales"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const front = MockPokemon.fresh(MockPokemon.base, {
    id: "front",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const behind = MockPokemon.fresh(MockPokemon.base, {
    id: "behind",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 8 },
  });
  const { engine, state } = buildMoveTestEngine([user, front, behind], { random: () => 0 });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "clanging-scales",
    targetPosition: { x: 3, y: 2 },
  });
  return { result, state };
}

describe("clanging-scales", () => {
  it("hits the foe inside the cone", () => {
    expect(damageTo(fire().result.events, "front")).toBeGreaterThan(0);
  });

  it("spares a foe behind the user", () => {
    expect(damageTo(fire().result.events, "behind")).toBe(0);
  });

  it("lowers the user's Defense by one stage", () => {
    expect(fire().state.pokemon.get("user")?.statStages[StatName.Defense]).toBe(-1);
  });
});
