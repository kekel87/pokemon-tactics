import { describe, expect, it } from "vitest";
import { PokedexStatus, regionPokedex } from "./pokedex";
import { buildTestSave } from "./test-saves";

describe("regionPokedex", () => {
  it("lists the 151 Kanto species in number order", () => {
    const entries = regionPokedex(buildTestSave("apres-labo"));

    expect(entries.map((entry) => entry.dexNumber)).toEqual(
      Array.from({ length: 151 }, (_, index) => index + 1),
    );
  });

  it("goes on to number 251 in Johto, without Unown and Smeargle, absent from the game", () => {
    const entries = regionPokedex(buildTestSave("johto-depart"));

    expect(entries.map((entry) => entry.dexNumber)).toEqual(
      Array.from({ length: 251 }, (_, index) => index + 1).filter(
        (dexNumber) => dexNumber !== 201 && dexNumber !== 235,
      ),
    );
  });

  it("tells unknown, seen and caught apart", () => {
    const save = buildTestSave("apres-labo");
    save.seen = ["pidgey"];
    save.caught = ["bulbasaur"];

    const entries = regionPokedex(save);

    expect([0, 15, 150].map((index) => entries[index])).toEqual([
      { dexNumber: 1, species: "bulbasaur", status: PokedexStatus.Caught },
      { dexNumber: 16, species: "pidgey", status: PokedexStatus.Seen },
      { dexNumber: 151, species: "mew", status: PokedexStatus.Unknown },
    ]);
  });
});
