import { describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { buildMoveTestEngine, MockPokemon, playMove } from "../../testing";

describe("final-gambit", () => {
  it("deals fixed damage equal to the user's current HP, then KOs the user", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = MockPokemon.fresh(MockPokemon.base, {
      id: "user",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      currentHp: 120,
      maxHp: 200,
      moveIds: ["final-gambit"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      definitionId: "pidgey",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 500,
      maxHp: 500,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([user, foe]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "user",
      moveId: "final-gambit",
      targetPosition: { x: 3, y: 2 },
    });

    expect(result.success).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBe(500 - 120);
    expect(state.pokemon.get("user")?.currentHp).toBe(0);
    vi.restoreAllMocks();
  });

  it("does nothing to a Ghost target and leaves the user alive (immunity → no connect)", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = MockPokemon.fresh(MockPokemon.base, {
      id: "user",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      currentHp: 120,
      maxHp: 200,
      moveIds: ["final-gambit"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      definitionId: "gastly",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([user, foe]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "user",
      moveId: "final-gambit",
      targetPosition: { x: 3, y: 2 },
    });

    expect(result.success).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
    expect(state.pokemon.get("user")?.currentHp).toBe(120);
    vi.restoreAllMocks();
  });

  it.each([
    ["weak", PokemonType.Normal],
    ["resistant", PokemonType.Psychic],
  ])("takes the user's HP from a %s target, whatever its type", (_name, type) => {
    const { events, foe, caster } = playMove("final-gambit", {
      caster: { currentHp: 60 },
      foe: { typeOverride: [type], currentHp: 300, maxHp: 300 },
    });

    expect(foe.currentHp).toBe(240);
    expect(caster.currentHp).toBe(0);
    expect(events).toContainEqual({
      type: BattleEventType.DamageDealt,
      targetId: "foe",
      amount: 60,
      effectiveness: 1,
    });
  });

  it("strikes the Clone of a weak target with the user's HP, no more", () => {
    const { events, caster, foe } = playMove("final-gambit", {
      caster: { currentHp: 60 },
      foe: { typeOverride: [PokemonType.Normal], substituteHp: 100 },
    });

    expect(foe.substituteHp).toBe(40);
    expect(foe.currentHp).toBe(400);
    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.DamageDealt, effectiveness: 1 }),
    );
    expect(caster.currentHp).toBe(0);
  });
});
