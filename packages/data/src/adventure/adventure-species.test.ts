import { describe, expect, it } from "vitest";
import { loadData } from "../load-data";
import { adventureSpecies } from "./adventure-species";
import { ITEM_EVOLUTIONS, LEVEL_EVOLUTIONS } from "./kanto-evolutions";

const { pokemon, moves } = loadData();
const playableMoves = new Set(moves.map(({ id }) => id));
const withoutMove = (ids: readonly string[]): string[] =>
  ids.filter(
    (id) => !adventureSpecies(id).learnset.some(({ moveId }) => playableMoves.has(moveId)),
  );

// Les rencontres, les dresseurs et les dons de chaque région se vérifient dans `describe-region.ts`.
describe("adventureSpecies", () => {
  it("knows every playable species and form, with a move the game plays", () => {
    const ids = pokemon.map(({ id }) => id).filter((id) => id !== "dummy");

    expect(withoutMove(ids)).toEqual([]);
  });

  it("knows both ends of every evolution, with a move the game plays", () => {
    const ids = [...LEVEL_EVOLUTIONS, ...ITEM_EVOLUTIONS].flatMap(({ from, to }) => [from, to]);

    expect(withoutMove(ids)).toEqual([]);
  });

  it("gives a form its own moves and experience, and the catch rate of its species", () => {
    const persian = adventureSpecies("persian");
    const alolan = adventureSpecies("persian-alola");

    expect(alolan.catchRate).toBe(persian.catchRate);
    expect(alolan.growthRate).toBe(persian.growthRate);
    expect(alolan.learnset).not.toEqual(persian.learnset);
    expect(adventureSpecies("meowstic-f").learnset).not.toEqual(
      adventureSpecies("meowstic").learnset,
    );
  });

  it("never teaches a move named after a mechanic the game refuses", () => {
    const learned = adventureSpecies("eternatus").learnset.map(({ moveId }) => moveId);

    expect(learned).not.toContain("dynamax-cannon");
    expect(learned).toContain("dragon-pulse");
  });
});
