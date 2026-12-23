import { describe, expect, it } from "vitest";
import { isFinalEvolutionStage } from "./final-evolution-stage";

describe("isFinalEvolutionStage", () => {
  it.each([
    ["Florizarre", "venusaur", true],
    ["Bulbizarre", "bulbasaur", false],
    ["Herbizarre", "ivysaur", false],
    ["Cosmog, two moves", "cosmog", false],
    ["Cosmovum, three moves", "cosmoem", false],
    ["Larvadar, one move", "blipbug", false],
    ["Verpom, three moves", "applin", false],
    ["Métamorph, without evolution", "ditto", true],
    ["Mewtwo, a legendary without evolution", "mewtwo", true],
  ])("%s → %s", (_label, pokemonId, expected) => {
    expect(isFinalEvolutionStage(pokemonId)).toBe(expected);
  });
});
