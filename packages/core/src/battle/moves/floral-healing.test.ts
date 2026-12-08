import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(allyX: number) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["floral-healing"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const ally = MockPokemon.fresh(MockPokemon.base, {
    id: "ally",
    playerId: PlayerId.Player1,
    position: { x: allyX, y: 2 },
    currentHp: 60,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 50 },
  });
  const { engine, state } = buildMoveTestEngine([caster, ally], { gridSize: 8 });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: caster.id,
    moveId: "floral-healing",
    targetPosition: { x: allyX, y: 2 },
  });
  return { result, state };
}

describe("floral-healing", () => {
  it("heals half of the ally's max HP at the maximum range (4 tiles)", () => {
    const { result, state } = fire(4);
    expect(result.success).toBe(true);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.HpRestored);
    expect(state.pokemon.get("ally")?.currentHp).toBe(160);
  });

  it("cannot target an ally beyond the range", () => {
    const { result } = fire(4 + 1);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
