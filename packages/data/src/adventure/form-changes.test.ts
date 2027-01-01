import { describe, expect, it } from "vitest";
import { loadData } from "../load-data";
import { getSpeciesId } from "../loaders/reference-index";
import { getLegalMoves } from "../team/learnset-resolver";
import { adventureSpecies } from "./adventure-species";
import { formMoveOf, formPartnerOf, formsOf } from "./form-changes";

const { pokemon, moves } = loadData();
const changing = pokemon.map(({ id }) => id).filter((id) => formsOf(id).length > 0);

describe("the Pokemon that change form at will", () => {
  it("keeps to one species each, with every form playable", () => {
    const playable = new Set(pokemon.map(({ id }) => id));
    for (const id of changing) {
      expect(formsOf(id)[0]).toBe(getSpeciesId(id));
      expect(new Set(formsOf(id).map(getSpeciesId)).size).toBe(1);
      expect(formsOf(id).filter((form) => !playable.has(form))).toEqual([]);
    }
  });

  it("teaches Hyperspace Fury to the only one that can use it", () => {
    const learns = (id: string) =>
      adventureSpecies(id).learnset.some(({ moveId }) => moveId === "hyperspace-fury");

    expect(learns("hoopa")).toBe(false);
    expect(learns("hoopa-unbound")).toBe(true);
  });

  it("brings a move the form can know, and a partner that exists", () => {
    const known = new Set(moves.map(({ id }) => id));
    for (const id of changing) {
      const move = formMoveOf(id);
      expect(move === undefined || (known.has(move) && getLegalMoves(id).has(move))).toBe(true);
      const partner = formPartnerOf(id);
      expect(partner === undefined || pokemon.some((entry) => entry.id === partner)).toBe(true);
    }
  });
});
