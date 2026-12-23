import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { buildMoveTestEngine, eventTypes, MockPokemon, playMove } from "../../testing";

describe("soak", () => {
  it("turns the target into pure Water", () => {
    const user = MockPokemon.fresh(MockPokemon.squirtle, {
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      moveIds: ["soak"],
    });
    const foe = MockPokemon.fresh(MockPokemon.bulbasaur, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
    });
    const { engine, state } = buildMoveTestEngine([user, foe]);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: user.id,
      moveId: "soak",
      targetPosition: foe.position,
    });

    expect(state.pokemon.get(foe.id)?.typeOverride).toEqual([PokemonType.Water]);
  });

  it("says nothing more when it comes back", () => {
    const { caster, events } = playMove("soak", { foe: { abilityId: "magic-bounce" } });

    expect(caster.typeOverride).toEqual([PokemonType.Water]);
    expect(eventTypes(events)).not.toContain(BattleEventType.MoveFailed);
  });
});
