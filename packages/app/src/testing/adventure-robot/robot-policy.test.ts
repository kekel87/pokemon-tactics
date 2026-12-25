import { AdventureItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { createOwnedPokemon, newAdventureSave } from "../../adventure/campaign/adventure-save";
import { levelAfterLoss, moveToForget, nextPurchase, wantsSpecies } from "./robot-policy";

function saveWith(...team: [species: string, level: number][]) {
  const save = newAdventureSave("Red");
  for (const [species, level] of team) {
    save.team.push(createOwnedPokemon(save, species, level, () => 0.5));
  }
  return save;
}

const STOCK = [
  AdventureItemId.PokeBall,
  AdventureItemId.Potion,
  AdventureItemId.SuperPotion,
  AdventureItemId.LeafStone,
];

describe("simulated player of the Adventure", () => {
  it("forgets its weakest move for a stronger one, and keeps its moves otherwise", () => {
    const known = ["growl", "tackle", "vine-whip", "leech-seed"];

    expect(moveToForget("bulbasaur", known, "razor-leaf")).toBe(0);
    expect(moveToForget("bulbasaur", ["tackle", "razor-leaf"], "growl")).toBeNull();
  });

  it("wants one Pokémon per family", () => {
    const save = saveWith(["butterfree", 12]);

    expect(wantsSpecies(save, "caterpie")).toBe(false);
    expect(wantsSpecies(save, "pikachu")).toBe(true);
  });

  it("buys balls first, then healing, then the stone its team can use", () => {
    const save = saveWith(["gloom", 25]);
    save.bag = {};
    const usesLeafStone = (itemId: string) => itemId === AdventureItemId.LeafStone;
    const next = () => nextPurchase(save, STOCK, usesLeafStone);
    save.money = 20_000;

    expect(next()).toBe(AdventureItemId.PokeBall);
    save.bag[AdventureItemId.PokeBall] = 8;
    expect(next()).toBe(AdventureItemId.SuperPotion);
    save.bag[AdventureItemId.SuperPotion] = 8;
    expect(next()).toBe(AdventureItemId.LeafStone);
    save.money = 100;
    expect(next()).toBeNull();
  });

  it("trains after a loss, unless its team was already far above the foe", () => {
    expect(levelAfterLoss(62, 60)).toBe(64);
    expect(levelAfterLoss(65, 14)).toBe(0);
    expect(levelAfterLoss(99, 98)).toBe(100);
  });
});
