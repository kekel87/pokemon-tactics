import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getLanguage, setLanguage } from "../../i18n";
import { createOwnedPokemon } from "./adventure-save";
import { type BoxSearch, BoxSort, searchBox, storedPokemon } from "./box-order";
import { buildTestSave } from "./test-saves";

function search(change: Partial<BoxSearch>) {
  const save = buildTestSave("apres-labo");
  const box = [
    createOwnedPokemon(save, "squirtle", 5),
    createOwnedPokemon(save, "bulbasaur", 8),
    createOwnedPokemon(save, "charmander", 30),
    createOwnedPokemon(save, "hoppip", 12),
  ];
  const found = searchBox(storedPokemon(box), {
    sort: BoxSort.Number,
    query: "",
    types: new Set(),
    generation: null,
    ...change,
  });
  expect(found.every(({ pokemon, index }) => box[index] === pokemon)).toBe(true);
  return found.map(({ pokemon }) => pokemon.species);
}

describe("searchBox", () => {
  const language = getLanguage();
  beforeEach(() => setLanguage("fr"));
  afterEach(() => setLanguage(language));

  it.each([
    [BoxSort.Recent, ["hoppip", "charmander", "bulbasaur", "squirtle"]],
    [BoxSort.Number, ["bulbasaur", "charmander", "squirtle", "hoppip"]],
    [BoxSort.Level, ["charmander", "hoppip", "bulbasaur", "squirtle"]],
    [BoxSort.Name, ["bulbasaur", "squirtle", "hoppip", "charmander"]],
  ])("sorts by %s", (sort, expected) => {
    expect(search({ sort })).toEqual(expected);
  });

  it.each([
    ["part of a name", { query: "sala" }, ["charmander"]],
    ["the name of a type", { query: "plante" }, ["bulbasaur", "hoppip"]],
    ["any of the types", { types: new Set(["fire", "water"]) }, ["charmander", "squirtle"]],
    ["a generation", { generation: 2 }, ["hoppip"]],
    ["everything at once", { query: "plante", generation: 1 }, ["bulbasaur"]],
    ["nothing", { query: "zzz" }, []],
  ])("finds by %s", (_, change, expected) => {
    expect(search(change)).toEqual(expected);
  });
});
