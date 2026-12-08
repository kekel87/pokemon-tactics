import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

describe("cotton-spore", () => {
  it("lowers Speed by 2 stages of every foe within radius 1, not those farther away", () => {
    const caster = MockPokemon.fresh(MockPokemon.base, {
      id: "caster",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      moveIds: ["cotton-spore"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const near = MockPokemon.fresh(MockPokemon.base, {
      id: "near",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const other = MockPokemon.fresh(MockPokemon.base, {
      id: "other",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 1 },
      derivedStats: { movement: 3, jump: 1, initiative: 9 },
    });
    const far = MockPokemon.fresh(MockPokemon.base, {
      id: "far",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 2 },
      derivedStats: { movement: 3, jump: 1, initiative: 8 },
    });
    const { engine, state } = buildMoveTestEngine([caster, near, other, far]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: caster.id,
      moveId: "cotton-spore",
      targetPosition: caster.position,
    });

    expect(result.success).toBe(true);
    expect(state.pokemon.get("near")?.statStages[StatName.Speed]).toBe(-2);
    expect(state.pokemon.get("other")?.statStages[StatName.Speed]).toBe(-2);
    expect(state.pokemon.get("far")?.statStages[StatName.Speed]).toBe(0);
    expect(state.pokemon.get("caster")?.statStages[StatName.Speed]).toBe(0);
  });
});
