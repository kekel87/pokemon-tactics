import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

describe("hone-claws", () => {
  it("raises Attack and Accuracy by one stage each, nothing else", () => {
    const user = MockPokemon.fresh(MockPokemon.base, {
      id: "user",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      moveIds: ["hone-claws"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 4 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([user, foe]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: user.id,
      moveId: "hone-claws",
      targetPosition: user.position,
    });

    expect(result.success).toBe(true);
    expect(result.events.filter((e) => e.type === BattleEventType.StatChanged)).toHaveLength(2);
    const pokemon = state.pokemon.get("user");
    expect(pokemon?.statStages[StatName.Attack]).toBe(1);
    expect(pokemon?.statStages[StatName.Accuracy]).toBe(1);
    expect(pokemon?.statStages[StatName.Speed]).toBe(0);
    expect(state.pokemon.get("foe")?.statStages[StatName.Attack]).toBe(0);
  });
});
