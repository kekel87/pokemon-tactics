import { describe, expect, it } from "vitest";
import { createOwnedPokemon } from "./adventure-save";
import { movePokemon, placeOf } from "./pokemon-places";
import { buildTestSave } from "./test-saves";

function saveWith(team: readonly string[], box: readonly string[]) {
  const save = buildTestSave("apres-labo");
  save.team = team.map((species) => createOwnedPokemon(save, species, 20));
  save.box = box.map((species) => createOwnedPokemon(save, species, 20));
  const species = () => ({
    team: save.team.map((pokemon) => pokemon.species),
    box: save.box.map((pokemon) => pokemon.species),
  });
  return { save, species };
}

describe("moving a Pokémon between places", () => {
  it("swaps two members of the team", () => {
    const { save, species } = saveWith(["pikachu", "pidgey", "geodude"], []);

    expect(movePokemon(save, { list: "team", index: 2 }, { list: "team", index: 0 })).toBe(true);
    expect(species().team).toEqual(["geodude", "pidgey", "pikachu"]);
  });

  it("swaps a member of the team with one from the PC", () => {
    const { save, species } = saveWith(["pikachu"], ["pidgey", "geodude"]);

    expect(movePokemon(save, { list: "box", index: 1 }, { list: "team", index: 0 })).toBe(true);
    expect(species()).toEqual({ team: ["geodude"], box: ["pidgey", "pikachu"] });
  });

  it("puts it last when the place is free", () => {
    const { save, species } = saveWith(["pikachu", "pidgey"], []);

    movePokemon(save, { list: "team", index: 0 }, { list: "team", index: 5 });
    expect(species().team).toEqual(["pidgey", "pikachu"]);
    movePokemon(save, { list: "team", index: 0 }, { list: "box", index: 0 });
    expect(species()).toEqual({ team: ["pikachu"], box: ["pidgey"] });
  });

  it("keeps a standing Pokémon in the team", () => {
    const { save, species } = saveWith(["pikachu", "pidgey"], ["geodude"]);
    for (const fainted of [save.team[1], save.box[0]]) {
      if (fainted !== undefined) {
        fainted.currentHp = 0;
      }
    }
    const before = species();

    expect(movePokemon(save, { list: "team", index: 0 }, { list: "box", index: 1 })).toBe(false);
    expect(movePokemon(save, { list: "team", index: 0 }, { list: "box", index: 0 })).toBe(false);
    expect(species()).toEqual(before);
  });

  it("refuses a seventh member and a move onto itself", () => {
    const six = ["pikachu", "pidgey", "geodude", "abra", "machop", "gastly"];
    const { save } = saveWith(six, ["rattata"]);

    expect(movePokemon(save, { list: "box", index: 0 }, { list: "team", index: 6 })).toBe(false);
    expect(movePokemon(save, { list: "team", index: 1 }, { list: "team", index: 1 })).toBe(false);
  });

  it("finds a Pokémon by its uid", () => {
    const { save } = saveWith(["pikachu"], ["pidgey", "geodude"]);

    expect(placeOf(save, save.box[1]?.uid ?? "")).toEqual({ list: "box", index: 1 });
    expect(placeOf(save, "nobody")).toBeNull();
  });
});
