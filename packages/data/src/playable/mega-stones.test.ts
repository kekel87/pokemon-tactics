import { HeldItemId, type PokemonInstance } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import itemsReference from "../../reference/items.json" with { type: "json" };
import pokemonReference from "../../reference/pokemon.json" with { type: "json" };
import { loadData } from "../load-data";
import { getSpeciesId } from "../loaders/reference-index";
import {
  getCurrentUnitName,
  getMegaName,
  isMegaForm,
  lockedMegaStones,
  MEGA_DEFINITIONS,
  MEGA_STONES,
  megaEvolutionWith,
  readMegaStones,
} from "./mega-stones";
import { playablePokemon } from "./playable-pokemon";

/** Their species is not at play yet: Némélios, Hexadron. */
const WAITING_STONES = ["falinksite", "pyroarite"];

const megaIds = new Set(
  pokemonReference.flatMap((species) =>
    ("forms" in species ? (species.forms ?? []) : [])
      .filter((form) => form.formType === "mega")
      .map((form) => form.id),
  ),
);

describe("getCurrentUnitName", () => {
  it("follows a mon into its Mega Evolution, and no other form", () => {
    const nameAs = (start: string, now: string) =>
      getCurrentUnitName(
        { definitionId: now, battleForms: [{ definitionId: start }] } as unknown as PokemonInstance,
        "fr",
      );
    expect(nameAs("charizard", "charizard")).toBe("Dracaufeu");
    expect(nameAs("charizard", "charizard-mega-x")).toBe("Méga-Dracaufeu X");
    expect(nameAs("aegislash", "aegislash-blade")).toBe("Exagide");
  });
});

describe("the table of Mega Stones", () => {
  const stones = readMegaStones(itemsReference);

  it("gives every stone of the reference a Mega of the species that holds it", () => {
    expect(stones.size).toBe(92);
    for (const { holderId, definitionId } of [...stones.values()].flat()) {
      expect(megaIds).toContain(definitionId);
      expect(getSpeciesId(definitionId)).toBe(getSpeciesId(holderId));
    }
  });

  it("gives every Mega of the reference a stone, but Rayquaza's", () => {
    const given = new Set([...stones.values()].flat().map(({ definitionId }) => definitionId));
    expect([...megaIds].filter((id) => !given.has(id))).toEqual(["rayquaza-mega"]);
  });

  it("puts at play every stone of a species of the roster", () => {
    const waiting = [...stones.keys()].filter((id) => !MEGA_STONES.has(id as HeldItemId));
    expect(waiting.sort()).toEqual(WAITING_STONES);
  });

  it("refuses a stone whose Mega is unknown", () => {
    const stone = {
      id: "pikachunite",
      megaEvolutions: [{ holderId: "pikachu", definitionId: "pikachu-mega" }],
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

  it("knows the talent of every Mega", () => {
    const { forms, abilityRegistry } = loadData();
    const silent = MEGA_DEFINITIONS.filter(({ formId }) => {
      const abilityId = forms.find(({ id }) => id === formId)?.abilityId;
      return abilityId === undefined || abilityRegistry.get(abilityId) === undefined;
    });
    expect(silent).toEqual([]);
  });

  it("asks Rayquaza for Draco-Ascension, whatever it holds", () => {
    const mega = { definitionId: "rayquaza-mega" };
    expect(megaEvolutionWith("rayquaza", undefined, ["dragon-ascent"])).toEqual(mega);
    expect(megaEvolutionWith("rayquaza", HeldItemId.Leftovers, ["dragon-ascent"])).toEqual(mega);
    expect(megaEvolutionWith("rayquaza", undefined, ["outrage"])).toBeUndefined();
    expect(megaEvolutionWith("mew", undefined, ["dragon-ascent"])).toBeUndefined();
  });

  it("asks Zygarde for its Forme Parfaite first", () => {
    expect(megaEvolutionWith("zygarde", HeldItemId.Zygardite)).toEqual({
      definitionId: "zygarde-mega",
      heldItemId: HeldItemId.Zygardite,
      fromDefinitionId: "zygarde-complete",
    });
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
