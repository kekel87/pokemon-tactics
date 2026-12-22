import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { Weather } from "../enums/weather";
import { buildItemTestEngine, buildMoveTestEngine, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function setter(id: string, abilityId: string, speed: number, column: number): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id,
    playerId: column % 2 === 0 ? PlayerId.Player1 : PlayerId.Player2,
    position: { x: column, y: 0 },
    abilityId,
    combatStats: { ...MockPokemon.base.combatStats, speed },
  });
}

describe("weather summoned by several abilities at battle start", () => {
  const pelipper = () => setter("pelipper", "drizzle", 65, 0);
  const torkoal = () => setter("torkoal", "drought", 20, 1);
  const abomasnow = () => setter("abomasnow", "snow-warning", 60, 2);

  it.each([
    ["faster first", () => [pelipper(), torkoal()]],
    ["slower first", () => [torkoal(), pelipper()]],
    ["three setters", () => [torkoal(), abomasnow(), pelipper()]],
  ])("keeps the slowest setter's weather (%s)", (_label, team) => {
    const { state } = buildMoveTestEngine(team());

    expect(state.weather).toBe(Weather.Sun);
    expect(state.weatherSetterPokemonId).toBe("torkoal");
    expect(state.weatherTurnsRemaining).toBe(5);
  });

  it("reports the weather clash", () => {
    const { engine } = buildMoveTestEngine([torkoal(), pelipper()]);

    expect(engine.consumeStartupEvents().map((event) => event.type)).toEqual([
      BattleEventType.WeatherSet,
      BattleEventType.WeatherWar,
      BattleEventType.WeatherSet,
    ]);
  });

  it.each([
    ["before", true],
    ["after", false],
  ])("Morphéo listed %s the setter enters in its weather form", (_label, first) => {
    const castform = MockPokemon.fresh(MockPokemon.base, {
      id: "castform",
      definitionId: "castform",
      abilityId: "forecast",
      position: { x: 3, y: 0 },
    });
    const { state } = buildItemTestEngine(first ? [castform, pelipper()] : [pelipper(), castform]);

    expect(state.pokemon.get("castform")?.typeOverride).toEqual([PokemonType.Water]);
  });
});
