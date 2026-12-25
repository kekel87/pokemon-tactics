import { isAdventureItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import pokemonReference from "../../reference/pokemon.json";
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
  /** Une forme régionale a la génération de sa région, pas celle de son espèce. */
  const generation = (species: string) => generationOf.get(species.replace(/-alola$/, ""));

  it("only evolves known species into the first seven generations", () => {
    for (const evolution of [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS]) {
      expect(generation(evolution.from), evolution.from).toBeDefined();
      expect(generation(evolution.to), evolution.to).toBeLessThanOrEqual(7);
    }
  });

  it("evolves each species by level only once per half", () => {
    const sources = LEVEL_EVOLUTIONS.map(({ from, half }) => `${from} ${half ?? ""}`);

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
});
