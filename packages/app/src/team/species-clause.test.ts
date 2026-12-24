import { MockTeam } from "@pokemon-tactic/core/testing";
import { describe, expect, it } from "vitest";
import { duplicateSpecies, speciesTakenIn } from "./species-clause";

const team = (...pokemonIds: string[]) =>
  MockTeam.of(...pokemonIds.map((pokemonId) => ({ pokemonId })));

describe("species clause of the team builder", () => {
  it("takes every form of a species with a Pokémon, and gives them back with it", () => {
    const isTaken = speciesTakenIn(team("rotom-wash", "raichu"));

    expect(["rotom", "rotom-wash", "rotom-heat", "raichu", "raichu-alola"].every(isTaken)).toBe(
      true,
    );
    expect(speciesTakenIn(team("raichu"))("rotom-heat")).toBe(false);
  });

  it("leaves the rest of the evolution family free", () => {
    const isTaken = speciesTakenIn(team("raichu-alola", "flareon"));

    expect(["pichu", "pikachu", "eevee", "vaporeon"].some(isTaken)).toBe(false);
  });

  it("points at the later slot of a saved duplicate, and only at duplicates", () => {
    expect(duplicateSpecies(team("rotom", "ninetales", "rotom-wash"))).toEqual([[0, 2]]);
    expect(duplicateSpecies(team("rotom", "ninetales"))).toEqual([]);
    expect(duplicateSpecies(team("pikachu", "raichu"))).toEqual([]);
    expect(duplicateSpecies(team())).toEqual([]);
  });
});
