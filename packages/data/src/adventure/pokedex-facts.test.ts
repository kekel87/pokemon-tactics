import { describe, expect, it } from "vitest";
import { evolutionFamily, pokedexFacts } from "./pokedex-facts";

describe("evolutionFamily", () => {
  it.each([
    ["charmander", [["charmander"], ["charmeleon"], ["charizard"]]],
    ["charizard", [["charmander"], ["charmeleon"], ["charizard"]]],
    ["tauros", [["tauros"]]],
    ["bellossom", [["oddish"], ["gloom"], ["vileplume", "bellossom"]]],
  ])("groups the family of %s by stage", (species, stages) => {
    expect(evolutionFamily(species)).toEqual(stages);
  });
});

describe("pokedexFacts", () => {
  it("reads the generation, height and weight of a species", () => {
    expect(pokedexFacts("bulbasaur")).toEqual({ generation: 1, height: 0.7, weight: 6.9 });
  });
});
