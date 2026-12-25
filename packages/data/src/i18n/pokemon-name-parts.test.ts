import { describe, expect, it } from "vitest";
import { getPokemonNameParts } from "./index";

describe("getPokemonNameParts", () => {
  it.each([
    ["tauros-paldea-blaze", "fr", "Tauros", "Forme de Paldea, Race Flamboyante"],
    ["tauros-paldea-blaze", "en", "Tauros", "Paldean Form (Blaze Breed)"],
    ["ninetales-alola", "fr", "Feunard", "Forme d'Alola"],
    ["ninetales-alola", "en", "Ninetales", "Alolan Form"],
    ["ninetales-alola", "es", "Ninetales", "Forma de Alola"],
    ["hoopa-unbound", "en", "Hoopa", "Unbound"],
    ["lycanroc-midnight", "en", "Lycanroc", "Midnight Form"],
    // Same types, but moves of its own.
    ["indeedee-f", "fr", "Wimessir", "Femelle"],
  ])("splits %s in %s", (pokemonId, language, species, form) => {
    expect(getPokemonNameParts(pokemonId, language)).toEqual({ species, form });
  });

  it.each([
    ["pumpkaboo-super", "Pitrouille"],
    ["landorus-therian", "Démétéros"],
  ])("keeps quiet the form of %s, same types and same moves", (pokemonId, species) => {
    expect(getPokemonNameParts(pokemonId, "fr")).toEqual({ species });
  });

  it("leaves a species whole", () => {
    expect(getPokemonNameParts("mr-mime", "fr")).toEqual({ species: "M. Mime" });
  });
});
