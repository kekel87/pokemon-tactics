import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { PlayerId } from "../enums/player-id";
import { Weather } from "../enums/weather";
import { buildMoveTestEngine, MockPokemon } from "../testing";

function speed(abilityId: string, weather: Weather): number {
  const holder = MockPokemon.fresh(MockPokemon.base, {
    id: "holder",
    playerId: PlayerId.Player1,
    position: { x: 1, y: 1 },
    abilityId,
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 4 },
  });
  const { engine, state } = buildMoveTestEngine([holder, foe]);
  state.weather = weather;
  state.weatherTurnsRemaining = 5;
  return engine.getEffectiveSpeed("holder");
}

describe("Chasse-Neige (slush-rush)", () => {
  it("doubles Speed under snow", () => {
    expect(speed("slush-rush", Weather.Snow)).toBe(100);
  });

  it("does nothing under another weather", () => {
    expect(speed("slush-rush", Weather.Rain)).toBe(50);
  });
});

describe("Mode Transe (zen-mode)", () => {
  it("is a known ability that changes nothing on its own", () => {
    expect(loadData().abilityRegistry.get("zen-mode")).toBeDefined();
    expect(speed("zen-mode", Weather.None)).toBe(50);
  });
});
