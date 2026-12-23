import { Nature, type TeamSet } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { duplicateFamilies, familyTakenIn } from "./species-clause";

function team(...pokemonIds: string[]): TeamSet {
  const slots = pokemonIds.map((pokemonId) => ({
    pokemonId,
    ability: "",
    nature: Nature.Hardy,
    moveIds: [],
    statSpread: {},
  }));
  return { id: "team", name: "Team", slots, createdAt: 0, updatedAt: 0 };
}

describe("species clause of the team builder", () => {
  it("takes the whole family with a Pokémon, and gives it back with it", () => {
    const isTaken = familyTakenIn(team("rotom-wash", "flareon"));

    expect(["rotom", "rotom-wash", "rotom-heat", "eevee", "vaporeon"].every(isTaken)).toBe(true);
    expect(isTaken("ninetales-alola")).toBe(false);
    expect(familyTakenIn(team("flareon"))("rotom-heat")).toBe(false);
  });

  it("points at the later slot of a saved duplicate, and only at duplicates", () => {
    expect(duplicateFamilies(team("rotom", "ninetales", "rotom-wash"))).toEqual([[0, 2]]);
    expect(duplicateFamilies(team("rotom", "ninetales"))).toEqual([]);
    expect(duplicateFamilies(team())).toEqual([]);
  });
});
