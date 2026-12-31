import { describe, expect, it } from "vitest";
import { setLanguage } from "../../i18n";
import { createOwnedPokemon } from "./adventure-save";
import { BoxSort, sortedBox } from "./box-order";
import { buildTestSave } from "./test-saves";

describe("sortedBox", () => {
  it.each([
    [BoxSort.Own, ["squirtle", "bulbasaur", "charmander", "oddish"]],
    [BoxSort.Number, ["bulbasaur", "charmander", "squirtle", "oddish"]],
    [BoxSort.Level, ["charmander", "oddish", "bulbasaur", "squirtle"]],
    [BoxSort.Type, ["squirtle", "charmander", "bulbasaur", "oddish"]],
  ])("sorts by %s and keeps each one's place in the save", (sort, expected) => {
    setLanguage("fr");
    const save = buildTestSave("apres-labo");
    const box = [
      createOwnedPokemon(save, "squirtle", 5),
      createOwnedPokemon(save, "bulbasaur", 8),
      createOwnedPokemon(save, "charmander", 30),
      createOwnedPokemon(save, "oddish", 12),
    ];

    const sorted = sortedBox(box, sort);

    expect(sorted.map(({ pokemon }) => pokemon.species)).toEqual(expected);
    expect(sorted.every(({ pokemon, index }) => box[index] === pokemon)).toBe(true);
  });
});
