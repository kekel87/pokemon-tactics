import { isAdventureItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import pokemonReference from "../../reference/pokemon.json";
import { ITEM_EVOLUTIONS, itemEvolutionOf, LEVEL_EVOLUTIONS } from "./kanto-evolutions";

const generationOf = new Map(
  (pokemonReference as unknown as { id: string; generation: number }[]).map((entry) => [
    entry.id,
    entry.generation,
  ]),
);

describe("Kanto evolutions of the Adventure", () => {
  it("only evolves known species into the first three generations", () => {
    for (const evolution of [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS]) {
      expect(generationOf.get(evolution.from), evolution.from).toBeDefined();
      expect(generationOf.get(evolution.to), evolution.to).toBeLessThanOrEqual(3);
    }
  });

  it("uses only items of the Adventure bag", () => {
    for (const evolution of ITEM_EVOLUTIONS) {
      expect(isAdventureItemId(evolution.item), evolution.item).toBe(true);
    }
  });

  it("evolves trade evolutions with the Linking Cord", () => {
    expect(itemEvolutionOf("kadabra", "linking-cord")?.to).toBe("alakazam");
    expect(itemEvolutionOf("kadabra", "moon-stone")).toBeUndefined();
  });

  it("lets Slowpoke and Golbat evolve by level", () => {
    expect(LEVEL_EVOLUTIONS).toContainEqual({ from: "slowpoke", to: "slowbro", level: 37 });
    expect(LEVEL_EVOLUTIONS.some((entry) => entry.from === "golbat")).toBe(true);
  });
});
