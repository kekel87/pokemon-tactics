import { AdventureItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { maxHpOf } from "./adventure-save";
import { healWithItem } from "./heal-item";
import { buildTestSave } from "./test-saves";

function injured(missing: number, potions = 2) {
  const save = buildTestSave("apres-labo");
  const pokemon = save.team[0];
  if (pokemon === undefined) {
    throw new Error("the test save has a team");
  }
  const maxHp = maxHpOf(pokemon);
  pokemon.currentHp = missing === Number.POSITIVE_INFINITY ? 0 : maxHp - missing;
  save.bag = { [AdventureItemId.Potion]: potions, [AdventureItemId.Antidote]: 1 };
  return { save, pokemon, maxHp };
}

describe("healWithItem", () => {
  it("restores what is missing, never more, and uses the item", () => {
    const { save, pokemon, maxHp } = injured(5);
    healWithItem(save, pokemon.uid, AdventureItemId.Potion);
    expect(pokemon.currentHp).toBe(maxHp);
    expect(save.bag[AdventureItemId.Potion]).toBe(1);
  });

  it.each([
    ["a Pokémon at full health", 0, 2, AdventureItemId.Potion],
    ["a fainted Pokémon", Number.POSITIVE_INFINITY, 2, AdventureItemId.Potion],
    ["an empty pocket", 5, 0, AdventureItemId.Potion],
    ["an item that heals no HP", 5, 2, AdventureItemId.Antidote],
  ])("changes nothing for %s", (_, missing, potions, itemId) => {
    const { save, pokemon } = injured(missing, potions);
    const before = structuredClone(save);
    healWithItem(save, pokemon.uid, itemId);
    expect(save).toEqual(before);
  });
});
