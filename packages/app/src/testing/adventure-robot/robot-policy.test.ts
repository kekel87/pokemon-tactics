import { AdventureItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { createOwnedPokemon, newAdventureSave } from "../../adventure/campaign/adventure-save";
import {
  isFit,
  moveToForget,
  nextPurchase,
  teamLevel,
  trainingNode,
  wantsRecruit,
  wantsSpecies,
} from "./robot-policy";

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

  it("rates its team on its strongest members, not on fresh recruits", () => {
    const save = saveWith(["bulbasaur", 20], ["pidgey", 3], ["pikachu", 16], ["geodude", 12]);

    expect(teamLevel(save.team)).toBe(16);
  });

  it("goes back to the Center once a member has fainted", () => {
    const save = saveWith(["bulbasaur", 20], ["pidgey", 20]);
    expect(isFit(save)).toBe(true);

    const [, second] = save.team;
    if (second !== undefined) {
      second.currentHp = 0;
    }
    expect(isFit(save)).toBe(false);
  });

  it("wants one Pokémon per family while the team has room", () => {
    const save = saveWith(["butterfree", 12]);

    expect(wantsRecruit(save)).toBe(true);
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

  it("trains against the strongest wild Pokémon it can beat, the weakest if none", () => {
    const places = [
      { node: "route-1-1", distance: 1 },
      { node: "route-4-1", distance: 5 },
      { node: "route-12-1", distance: 2 },
    ];

    expect(trainingNode(places, 15)).toBe("route-4-1");
    expect(trainingNode(places, 2)).toBe("route-1-1");
    expect(trainingNode([], 15)).toBeNull();
  });
});
