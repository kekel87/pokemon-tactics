import { describe, expect, it } from "vitest";
import { getPokemonNameParts } from "./index";

describe("getPokemonNameParts", () => {
  it.each([
    ["tauros-paldea-blaze", "fr", "Tauros", "de Paldea, Race Flamboyante"],
    ["tauros-paldea-blaze", "en", "Tauros", "Paldean (Blaze Breed)"],
    ["ninetales-alola", "fr", "Feunard", "d'Alola"],
    ["ninetales-alola", "en", "Ninetales", "Alolan"],
    ["ninetales-alola", "es", "Ninetales", "de Alola"],
    ["hoopa-unbound", "en", "Hoopa", "Unbound"],
    // Its base form is not on the roster: the species name comes from the reference.
    ["gimmighoul-roaming", "fr", "Mordudor", "Forme Marche"],
  ])("splits %s in %s", (pokemonId, language, species, form) => {
    expect(getPokemonNameParts(pokemonId, language)).toEqual({ species, form });
  });

  it("leaves a species whole", () => {
    expect(getPokemonNameParts("mr-mime", "fr")).toEqual({ species: "M. Mime" });
  });
});
