import { describe, expect, it } from "vitest";
import {
  matchesFilter,
  nationalPokedex,
  type PokedexEntry,
  PokedexFilter,
  PokedexStatus,
  pokedexProgress,
} from "./pokedex";
import { buildTestSave } from "./test-saves";

const ofGeneration = (entries: readonly PokedexEntry[], generation: number) =>
  entries.filter((entry) => entry.generation === generation);

describe("nationalPokedex", () => {
  it("lists the 151 Kanto species in number order", () => {
    const kanto = ofGeneration(nationalPokedex(buildTestSave("apres-labo")), 1);

    expect(kanto.map((entry) => entry.dexNumber)).toEqual(
      Array.from({ length: 151 }, (_, index) => index + 1),
    );
  });

  it("goes on to number 251 for Johto, without Unown and Smeargle, absent from the game", () => {
    const johto = ofGeneration(nationalPokedex(buildTestSave("apres-labo")), 2);

    expect(johto.map((entry) => entry.dexNumber)).toEqual(
      Array.from({ length: 100 }, (_, index) => index + 152).filter(
        (dexNumber) => dexNumber !== 201 && dexNumber !== 235,
      ),
    );
  });

  it("tells unknown, seen and caught apart, counts and filters them", () => {
    const save = buildTestSave("apres-labo");
    save.seen = ["pidgey"];
    save.caught = ["bulbasaur"];

    const kanto = ofGeneration(nationalPokedex(save), 1);
    const read = (filter: PokedexFilter) =>
      kanto.filter((entry) => matchesFilter(entry, filter)).map(({ species }) => species);

    expect([0, 15, 150].map((index) => kanto[index]?.status)).toEqual([
      PokedexStatus.Caught,
      PokedexStatus.Seen,
      PokedexStatus.Unknown,
    ]);
    expect(pokedexProgress(kanto)).toEqual({ seen: 2, caught: 1, total: 151 });
    expect(read(PokedexFilter.All)).toHaveLength(151);
    expect(read(PokedexFilter.ToCatch)).toHaveLength(150);
    expect(read(PokedexFilter.SeenOnly)).toEqual(["pidgey"]);
    expect(read(PokedexFilter.Caught)).toEqual(["bulbasaur"]);
  });
});
