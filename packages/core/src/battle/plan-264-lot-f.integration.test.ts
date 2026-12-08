import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { Weather } from "../enums/weather";
import { buildItemTestEngine, damageTo, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function attack(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
  roll: number,
  weather: Weather = Weather.None,
) {
  vi.spyOn(Math, "random").mockReturnValue(roll);
  const { engine, state } = buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "player",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      orientation: Direction.East,
      derivedStats: { movement: 4, jump: 1, initiative: 100 },
      typeOverride: [PokemonType.Normal],
      moveIds: [moveId],
      ...playerOverrides,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      currentHp: 300,
      maxHp: 300,
      derivedStats: { movement: 4, jump: 1, initiative: 10 },
      typeOverride: [PokemonType.Psychic],
      ...foeOverrides,
    }),
  ]);
  state.weather = weather;
  state.weatherTurnsRemaining = weather === Weather.None ? 0 : 5;
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: { x: 3, y: 2 },
  });
  vi.restoreAllMocks();
  return { state, damage: damageTo(result.events, "foe") };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Assurance Échec (blunder-policy)", () => {
  it("raises Speed by two and is consumed after a miss", () => {
    const { state } = attack({ heldItemId: HeldItemId.BlunderPolicy }, {}, "hydro-pump", 0.99);
    const player = state.pokemon.get("player");

    expect(player?.statStages.speed).toBe(2);
    expect(player?.heldItemId).toBeUndefined();
  });

  it("stays when the move hits", () => {
    const { state } = attack({ heldItemId: HeldItemId.BlunderPolicy }, {}, "hydro-pump", 0.5);

    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.BlunderPolicy);
  });
});

describe("Parapluie Solide (utility-umbrella)", () => {
  it("cancels the sun boost on a Fire move hitting the holder", () => {
    const umbrella = { heldItemId: HeldItemId.UtilityUmbrella };
    const plain = attack({}, {}, "ember", 0.5).damage;

    expect(attack({}, {}, "ember", 0.5, Weather.Sun).damage).toBeGreaterThan(plain);
    expect(attack({}, umbrella, "ember", 0.5, Weather.Sun).damage).toBe(plain);
  });
});
