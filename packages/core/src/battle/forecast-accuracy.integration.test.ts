import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { CASTER_TILE, damageTo, endActiveTurn, FOE_TILE, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("damage forecast from a tile the attacker could walk to", () => {
  it("counts the field zone of that tile, not of the current one", () => {
    const { engine, state } = setupMove("thunder-shock");
    const inZone = { x: 1, y: 2 };
    state.fieldTerrains = [
      {
        kind: FieldTerrain.Electric,
        casterId: "caster",
        tiles: [inZone],
        anchor: inZone,
        remainingTurns: 5,
      },
    ];
    const from = (tile: typeof inZone) =>
      engine.estimateDamage("caster", "thunder-shock", "foe", undefined, tile)?.max ?? 0;

    expect(from(inZone)).toBeGreaterThan(from(CASTER_TILE));
  });
});

describe("Don Floral (flower-gift)", () => {
  it("still boosts its holder in the forecast from a far tile", () => {
    const farTile = { x: 5, y: 2 };
    const maxFrom = (caster: Partial<PokemonInstance>) => {
      const { engine, state } = setupMove("seed-bomb", { caster });
      state.weather = Weather.Sun;
      state.weatherTurnsRemaining = 5;
      return engine.estimateDamage("caster", "seed-bomb", "foe", undefined, farTile)?.max ?? 0;
    };

    expect(maxFrom({ abilityId: "flower-gift" })).toBeGreaterThan(maxFrom({}) * 1.4);
  });
});

describe("Ball'Météo (weather-ball) under sun", () => {
  it("hits a Ghost type, as announced", () => {
    const { engine, state } = setupMove("weather-ball", {
      foe: { typeOverride: [PokemonType.Ghost] },
    });
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 5;
    const forecast = engine.estimateDamage("caster", "weather-ball", "foe");
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "weather-ball",
      targetPosition: FOE_TILE,
    });

    expect(forecast?.min).toBeGreaterThan(0);
    expect(damageTo(events, "foe")).toBeGreaterThanOrEqual(forecast?.min ?? 0);
  });
});

describe("Protéen (protean)", () => {
  function useMoveUnderSun(moveId: string, caster: Partial<PokemonInstance>) {
    const { engine, state } = setupMove(moveId, { caster });
    state.weather = Weather.Sun;
    state.weatherTurnsRemaining = 5;
    const forecast = engine.estimateDamage("caster", moveId, "foe");
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: FOE_TILE,
    });
    return { forecast, dealt: damageTo(events, "foe"), caster: state.pokemon.get("caster") };
  }

  it("takes the weather's type with Ball'Météo", () => {
    const { caster } = useMoveUnderSun("weather-ball", { abilityId: "protean" });

    expect(caster?.typeOverride).toEqual([PokemonType.Fire]);
  });

  it.each(["weather-ball", "ember"])("has its same-type bonus in the forecast of %s", (moveId) => {
    const water = { typeOverride: [PokemonType.Water] };
    const { forecast, dealt } = useMoveUnderSun(moveId, { abilityId: "protean", ...water });
    const plain = useMoveUnderSun(moveId, water).forecast;

    expect(forecast?.max).toBeGreaterThan((plain?.max ?? 0) * 1.4);
    expect(dealt).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(forecast?.max ?? 0);
  });
});

describe("Météo (forecast) when the weather runs out", () => {
  it("drops the weather's type at the end of that very turn", () => {
    const { engine, state } = setupMove("tackle", { foe: { abilityId: "forecast" } });
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 1;
    state.weatherSetterPokemonId = "caster";
    const foe = state.pokemon.get("foe");
    if (foe) {
      foe.typeOverride = [PokemonType.Water];
    }
    endActiveTurn(engine);

    expect(state.weather).toBe(Weather.None);
    expect(foe?.typeOverride).not.toEqual([PokemonType.Water]);
  });
  it("drops it too when the weather's setter sleeps through its turn", () => {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId: "forecast", typeOverride: [PokemonType.Water] },
      foe: { statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }] },
    });
    state.weather = Weather.Rain;
    state.weatherTurnsRemaining = 1;
    state.weatherSetterPokemonId = "foe";
    endActiveTurn(engine);

    expect(state.weather).toBe(Weather.None);
    expect(state.pokemon.get("caster")?.typeOverride).not.toEqual([PokemonType.Water]);
  });
});
