import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { Weather } from "../../enums/weather";
import { buildMoveRegistry, buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";
import { computeEffectiveAccuracy } from "../accuracy-check";

function fire(random = 0) {
  const user = MockPokemon.fresh(MockPokemon.base, {
    id: "user",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["sandsear-storm"],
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
  const side = MockPokemon.fresh(MockPokemon.base, {
    id: "side",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 1 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 9 },
  });
  const behind = MockPokemon.fresh(MockPokemon.base, {
    id: "behind",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 8 },
  });
  const { engine, state } = buildMoveTestEngine([user, front, side, behind], {
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: user.id,
    moveId: "sandsear-storm",
    targetPosition: { x: 3, y: 2 },
  });
  return { result, state };
}

describe("sandsear-storm", () => {
  it("hits every foe inside the cone", () => {
    const { result } = fire();
    expect(damageTo(result.events, "front")).toBeGreaterThan(0);
    expect(damageTo(result.events, "side")).toBeGreaterThan(0);
  });

  it("spares a foe behind the user", () => {
    expect(damageTo(fire().result.events, "behind")).toBe(0);
  });

  it("burns a foe in the cone on a lucky 20% roll", () => {
    expect(fire(0).state.pokemon.get("front")?.statusEffects).toContainEqual(
      expect.objectContaining({ type: StatusType.Burned }),
    );
  });

  it("does not burn on an unlucky roll", () => {
    const { result, state } = fire(0.5);
    expect(damageTo(result.events, "front")).toBeGreaterThan(0);
    expect(state.pokemon.get("front")?.statusEffects).toHaveLength(0);
  });

  it("is a sure hit under rain, unlike under clear skies (80%)", () => {
    const sandsearStorm = buildMoveRegistry().get("sandsear-storm");
    if (sandsearStorm === undefined) {
      throw new Error("sandsear-storm missing from the move registry");
    }
    const { state } = fire();
    const user = state.pokemon.get("user");
    const front = state.pokemon.get("front");
    if (user === undefined || front === undefined) {
      throw new Error("fixture pokemon missing");
    }
    expect(computeEffectiveAccuracy(sandsearStorm, user, front, 0, undefined, state)).toBe(80);
    state.weather = Weather.Rain;
    expect(computeEffectiveAccuracy(sandsearStorm, user, front, 0, undefined, state)).toBeNull();
  });
});
