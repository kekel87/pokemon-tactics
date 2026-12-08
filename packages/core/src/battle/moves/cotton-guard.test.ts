import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, endActiveTurn, endTurnUntilActor, MockPokemon } from "../../testing";

function setup() {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["cotton-guard"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 4 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  return { user, ...buildMoveTestEngine([user, foe]) };
}

describe("cotton-guard", () => {
  it("raises Defense by 3 stages and nothing else", () => {
    const { engine, state, user } = setup();
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: user.id,
      moveId: "cotton-guard",
      targetPosition: user.position,
    });

    expect(result.success).toBe(true);
    expect(result.events.filter((e) => e.type === BattleEventType.StatChanged)).toHaveLength(1);
    const pokemon = state.pokemon.get("user");
    expect(pokemon?.statStages[StatName.Defense]).toBe(3);
    expect(pokemon?.statStages[StatName.SpDefense]).toBe(0);
  });

  it("stacks on a second use but is capped at +6", () => {
    const { engine, state, user } = setup();
    const cast = () =>
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: user.id,
        moveId: "cotton-guard",
        targetPosition: user.position,
      });
    cast();
    endActiveTurn(engine);
    endTurnUntilActor(engine, state, user.id);
    expect(cast().success).toBe(true);
    expect(state.pokemon.get("user")?.statStages[StatName.Defense]).toBe(6);
    endActiveTurn(engine);
    endTurnUntilActor(engine, state, user.id);
    cast();
    expect(state.pokemon.get("user")?.statStages[StatName.Defense]).toBe(6);
  });
});
