import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire() {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["prismatic-laser"],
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
    moveId: "prismatic-laser",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("prismatic-laser", () => {
  it("hits every foe along the line up to its length (5 tiles)", () => {
    const { result } = fire();
    expect(damageTo(result.events, "foe-2")).toBeGreaterThan(0);
    expect(damageTo(result.events, "foe-5")).toBeGreaterThan(0);
  });

  it("spares a foe past the end of the line", () => {
    expect(damageTo(fire().result.events, "foe-6")).toBe(0);
  });

  it("forces the user to recharge", () => {
    const { result, state } = fire();
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.RechargeStarted);
    expect(state.pokemon.get("user")?.recharging).toBe(true);
  });
});
