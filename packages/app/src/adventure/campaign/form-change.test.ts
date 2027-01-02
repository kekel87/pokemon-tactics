import { describe, expect, it } from "vitest";
import { type AdventureSave, createOwnedPokemon, newAdventureSave } from "./adventure-save";
import { changeForm, formChoicesOf } from "./form-change";
import { freeMovesOf, specialMovesOf } from "./team-moves";

function owner(species: string, moveIds: string[]) {
  const save: AdventureSave = newAdventureSave("Red");
  const pokemon = createOwnedPokemon(save, species, 50, () => 0);
  pokemon.moveIds = moveIds;
  save.team.push(pokemon);
  return { save, pokemon };
}

describe("changing form", () => {
  it("brings the move of the form, and takes it back with it", () => {
    const { save, pokemon } = owner("rotom", ["thunder-shock", "uproar"]);

    expect(changeForm(save, pokemon.uid, "rotom-wash")).toBe(true);
    expect(pokemon.species).toBe("rotom-wash");
    expect(pokemon.moveIds).toEqual(["thunder-shock", "uproar", "hydro-pump"]);

    changeForm(save, pokemon.uid, "rotom-heat");

    expect(pokemon.moveIds).toEqual(["thunder-shock", "uproar", "overheat"]);
  });

  it("leaves four moves alone: the one of the form waits for free", () => {
    const known = ["thunder-shock", "uproar", "thunderbolt", "shadow-ball"];
    const { save, pokemon } = owner("rotom", known);

    changeForm(save, pokemon.uid, "rotom-wash");

    expect(pokemon.moveIds).toEqual(known);
    expect(freeMovesOf(save, pokemon)).toContainEqual({ moveId: "hydro-pump", level: 0 });
    expect(specialMovesOf(save, pokemon).map(({ moveId }) => moveId)).not.toContain("hydro-pump");
  });

  it("never leaves a Pokemon without a move", () => {
    const { save, pokemon } = owner("hoopa-unbound", ["hyperspace-fury"]);

    changeForm(save, pokemon.uid, "hoopa");

    expect(pokemon.moveIds).toHaveLength(1);
    expect(pokemon.moveIds).not.toContain("hyperspace-fury");
  });

  it("keeps its share of HP, without healing on the way back, and a fainted one fainted", () => {
    const { save, pokemon } = owner("zygarde", ["bite"]);
    pokemon.currentHp = 10;

    changeForm(save, pokemon.uid, "zygarde-10");

    expect(pokemon.currentHp).toBe(7);

    changeForm(save, pokemon.uid, "zygarde");

    expect(pokemon.currentHp).toBe(10);

    changeForm(save, pokemon.uid, "zygarde-10");

    pokemon.currentHp = 0;
    changeForm(save, pokemon.uid, "zygarde");

    expect(pokemon.currentHp).toBe(0);
  });

  it("asks Kyurem for its partner", () => {
    const { save, pokemon } = owner("kyurem", ["glaciate"]);

    expect(formChoicesOf(save, pokemon)).toEqual([]);
    expect(changeForm(save, pokemon.uid, "kyurem-white")).toBe(false);

    save.box.push(createOwnedPokemon(save, "reshiram", 50, () => 0));

    expect(formChoicesOf(save, pokemon)).toEqual(["kyurem", "kyurem-white"]);
    expect(changeForm(save, pokemon.uid, "kyurem-white")).toBe(true);
    expect(pokemon.moveIds).toEqual(["ice-burn"]);
  });

  it("offers nothing to the others", () => {
    const { save, pokemon } = owner("pikachu", ["thunder-shock"]);

    expect(formChoicesOf(save, pokemon)).toEqual([]);
    expect(changeForm(save, pokemon.uid, "raichu")).toBe(false);
  });
});
