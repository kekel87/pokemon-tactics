import { isAdventureItemId, PokemonGender } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import pokemonReference from "../../reference/pokemon.json";
import { getSpeciesId } from "../loaders/reference-index";
import {
  ITEM_EVOLUTIONS,
  itemEvolutionOf,
  LEVEL_EVOLUTIONS,
  levelEvolutionOf,
} from "./kanto-evolutions";

const generationOf = new Map(
  (pokemonReference as unknown as { id: string; generation: number }[]).map((entry) => [
    entry.id,
    entry.generation,
  ]),
);

describe("evolutions of the Adventure", () => {
  /** Une forme compte pour son espèce. */
  const generation = (species: string) => generationOf.get(getSpeciesId(species));

  it("only evolves known species into the first nine generations", () => {
    for (const evolution of [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS]) {
      expect(generation(evolution.from), evolution.from).toBeDefined();
      expect(generation(evolution.to), evolution.to).toBeLessThanOrEqual(9);
    }
  });

  it("evolves each species by level only once per half or gender", () => {
    const sources = LEVEL_EVOLUTIONS.map(
      ({ from, half, gender }) => `${from} ${half ?? gender ?? ""}`,
    );

    expect(sources.filter((source, index) => sources.indexOf(source) !== index)).toEqual([]);
  });

  it("gives each species one evolution per item, half and gender", () => {
    const sources = ITEM_EVOLUTIONS.map(
      ({ from, item, half, gender }) => `${from} ${item} ${half ?? gender ?? ""}`,
    );

    expect(sources.filter((source, index) => sources.indexOf(source) !== index)).toEqual([]);
  });

  it("uses only items of the Adventure bag", () => {
    for (const evolution of ITEM_EVOLUTIONS) {
      expect(isAdventureItemId(evolution.item), evolution.item).toBe(true);
    }
  });

  it("evolves trade evolutions with the Linking Cord", () => {
    expect(itemEvolutionOf({ species: "kadabra" }, "linking-cord")?.to).toBe("alakazam");
    expect(itemEvolutionOf({ species: "kadabra" }, "moon-stone")).toBeUndefined();
  });

  it("lets Slowpoke and Golbat evolve by level", () => {
    expect(LEVEL_EVOLUTIONS).toContainEqual({ from: "slowpoke", to: "slowbro", level: 37 });
    expect(LEVEL_EVOLUTIONS.some((entry) => entry.from === "golbat")).toBe(true);
  });

  it("splits Wurmple and Clamperl in two halves, by personality", () => {
    const wurmple = (personality: number) =>
      levelEvolutionOf({ species: "wurmple", personality }, 7)?.to;
    const clamperl = (personality: number) =>
      itemEvolutionOf({ species: "clamperl", personality }, "linking-cord")?.to;

    expect([wurmple(0), wurmple(4), wurmple(5), wurmple(9)]).toEqual([
      "silcoon",
      "silcoon",
      "cascoon",
      "cascoon",
    ]);
    expect([clamperl(4), clamperl(5)]).toEqual(["huntail", "gorebyss"]);
    expect(levelEvolutionOf({ species: "wurmple" }, 7)?.to).toBe("silcoon");
  });

  it("follows the gender of Burmy and Combee, whatever their personality", () => {
    const evolved = (species: string, gender: PokemonGender) =>
      [0, 9].map((personality) => levelEvolutionOf({ species, gender, personality }, 21)?.to);

    expect(evolved("burmy", PokemonGender.Female)).toEqual(["wormadam", "wormadam"]);
    expect(evolved("burmy", PokemonGender.Male)).toEqual(["mothim", "mothim"]);
    expect(evolved("combee", PokemonGender.Female)).toEqual(["vespiquen", "vespiquen"]);
    expect(evolved("combee", PokemonGender.Male)).toEqual([undefined, undefined]);
  });

  it("follows the gender of Espurr and Salandit", () => {
    const evolved = (species: string, gender: PokemonGender) =>
      levelEvolutionOf({ species, gender }, 33)?.to;

    expect(evolved("espurr", PokemonGender.Male)).toBe("meowstic");
    expect(evolved("espurr", PokemonGender.Female)).toBe("meowstic-f");
    expect(evolved("salandit", PokemonGender.Male)).toBeUndefined();
    expect(evolved("salandit", PokemonGender.Female)).toBe("salazzle");
  });
});
