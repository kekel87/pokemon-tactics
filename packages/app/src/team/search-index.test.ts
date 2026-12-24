import { getPokemonName } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { Language } from "../i18n";
import { buildSearchText, matchesSearch } from "./search-index";

function pokemonSearchText(pokemonId: string): string {
  return buildSearchText(
    ...Object.values(Language).map((language) => getPokemonName(pokemonId, language)),
    pokemonId,
  );
}

describe("matchesSearch", () => {
  const alolanNinetales = pokemonSearchText("ninetales-alola");

  it.each([
    "feunard alola",
    "alola feunard",
    "Feunard d'Alola",
    "feunard d’alola",
    "feunard dalola",
    "feunard de alola",
    "alolan ninetales",
    "ninetales alolan",
    "ninetales alola",
    "ninetales de alola",
    "feun",
  ])("finds Feunard d'Alola with « %s »", (query) => {
    expect(matchesSearch(alolanNinetales, query)).toBe(true);
  });

  it.each(["feunard galar", "goupix alola", "feunard ninetales"])("rejects « %s »", (query) => {
    expect(matchesSearch(alolanNinetales, query)).toBe(false);
  });

  it("finds one breed of Tauros in each language", () => {
    const blazeTauros = pokemonSearchText("tauros-paldea-blaze");
    for (const query of ["tauros flamboyante", "tauros blaze", "tauros ardiente"]) {
      expect(matchesSearch(blazeTauros, query)).toBe(true);
      expect(matchesSearch(pokemonSearchText("tauros-paldea-aqua"), query)).toBe(false);
    }
  });

  it("keeps the matches on a whole name typed without separators", () => {
    const stoneEdge = buildSearchText("Lame de Roc", "Stone Edge", "stone-edge");
    expect(matchesSearch(stoneEdge, "lamederoc")).toBe(true);
    expect(matchesSearch(stoneEdge, "lame roc")).toBe(true);
    expect(matchesSearch(stoneEdge, "")).toBe(true);
  });

  it("does not turn a lone linking word into a wildcard", () => {
    expect(matchesSearch(pokemonSearchText("pikachu"), "de")).toBe(false);
  });
});
