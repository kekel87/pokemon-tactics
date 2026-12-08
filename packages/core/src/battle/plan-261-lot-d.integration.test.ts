import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { PlayerId } from "../enums/player-id";
import { Weather } from "../enums/weather";
import { buildMoveTestEngine, MockPokemon } from "../testing";
import { getEffectiveInitiative } from "./initiative-calculator";

function initiative(abilityId: string, weather: Weather): number {
  const holder = MockPokemon.fresh(MockPokemon.base, {
    id: "holder",
    playerId: PlayerId.Player1,
    position: { x: 1, y: 1 },
    abilityId,
    derivedStats: { movement: 4, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 4, y: 4 },
  });
  const { state } = buildMoveTestEngine([holder, foe]);
  state.weather = weather;
  state.weatherTurnsRemaining = 5;
  return getEffectiveInitiative(holder, state, loadData().abilityRegistry);
}

describe("Chasse-Neige (slush-rush)", () => {
  it("doubles Speed under snow", () => {
    expect(initiative("slush-rush", Weather.Snow)).toBe(200);
  });

  it("does nothing under another weather", () => {
    expect(initiative("slush-rush", Weather.Rain)).toBe(100);
  });
});

describe("Mode Transe (zen-mode)", () => {
  it("is a known ability that changes nothing on its own", () => {
    expect(loadData().abilityRegistry.get("zen-mode")).toBeDefined();
    expect(initiative("zen-mode", Weather.None)).toBe(100);
  });
});
