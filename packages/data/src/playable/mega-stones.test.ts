import { HeldItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import itemsReference from "../../reference/items.json" with { type: "json" };
import pokemonReference from "../../reference/pokemon.json" with { type: "json" };
import { loadData } from "../load-data";
import {
  getMegaName,
  isMegaForm,
  lockedMegaStones,
  megaEvolutionWith,
  readMegaStones,
} from "./mega-stones";
import { playablePokemon } from "./playable-pokemon";

/** Filed as stones by the reference because of their name's ending. */
const NOT_STONES = ["black-augurite", "eviolite"];

const megaIds = new Set(
  pokemonReference.flatMap((species) =>
    ("forms" in species ? (species.forms ?? []) : [])
      .filter((form) => form.formType === "mega")
      .map((form) => form.id),
  ),
);

describe("the table of Mega Stones", () => {
  const stones = readMegaStones(itemsReference);

  it("gives every stone of the reference a Mega of its own species", () => {
    const filed = itemsReference
      .filter(({ category, id }) => category === "mega-stone" && !NOT_STONES.includes(id))
      .map(({ id }) => id);

    expect([...stones.keys()].sort()).toEqual(filed.sort());
    expect(stones.size).toBe(47);
    for (const { speciesId, definitionId } of stones.values()) {
      expect(megaIds).toContain(definitionId);
      expect(definitionId.startsWith(`${speciesId}-mega`)).toBe(true);
    }
  });

  it("never gives two stones the same Mega", () => {
    expect(new Set([...stones.values()].map(({ definitionId }) => definitionId)).size).toBe(47);
  });

  it("refuses a stone whose Mega is unknown", () => {
    const stone = {
      id: "pikachunite",
      category: "mega-stone",
      shortDescription: { en: "Allows Pikachu to Mega Evolve into Mega Pikachu." },
    };
    expect(() => readMegaStones([stone])).toThrow("pikachunite");
  });
});

describe("the Megas of the battle", () => {
  it.each([
    ["mawile", HeldItemId.Mawilite, "mawile-mega", "huge-power"],
    ["charizard", HeldItemId.CharizarditeX, "charizard-mega-x", "tough-claws"],
    ["charizard", HeldItemId.CharizarditeY, "charizard-mega-y", "drought"],
    ["kangaskhan", HeldItemId.Kangaskhanite, "kangaskhan-mega", "parental-bond"],
  ])("%s holding %s becomes %s", (speciesId, itemId, definitionId, abilityId) => {
    expect(megaEvolutionWith(speciesId, itemId)).toEqual({ definitionId, heldItemId: itemId });
    const { forms, abilityRegistry } = loadData();
    expect(forms.find(({ id }) => id === definitionId)?.abilityId).toBe(abilityId);
    expect(abilityRegistry.get(abilityId)).toBeDefined();
  });

  it("gives nothing to another species, nor with an ordinary item", () => {
    expect(megaEvolutionWith("pikachu", HeldItemId.Mawilite)).toBeUndefined();
    expect(megaEvolutionWith("mawile", HeldItemId.Leftovers)).toBeUndefined();
    expect(megaEvolutionWith("mawile", undefined)).toBeUndefined();
  });

  it("never lists a Mega among the Pokémon to pick", () => {
    expect(playablePokemon.filter(({ id }) => megaIds.has(id) || isMegaForm(id))).toEqual([]);
  });

  it("locks to a species the stones at play that are its own", () => {
    const held = [HeldItemId.CharizarditeX, HeldItemId.Mawilite, HeldItemId.CharizarditeX];
    expect(lockedMegaStones("charizard", held)).toEqual([HeldItemId.CharizarditeX]);
    expect(lockedMegaStones("charizard", [])).toEqual([]);
  });

  it("names each Mega in the three languages", () => {
    const names = (id: string) => ["fr", "en", "es"].map((language) => getMegaName(id, language));
    expect(names("mawile-mega")).toEqual(["Méga-Mysdibule", "Mega Mawile", "Mega-Mawile"]);
    expect(names("charizard-mega-y")).toEqual([
      "Méga-Dracaufeu Y",
      "Mega Charizard Y",
      "Mega-Charizard Y",
    ]);
    expect(getMegaName("mawile", "fr")).toBeNull();
  });
});
