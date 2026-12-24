import { HeldItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { loadData } from "../load-data";
import {
  HELD_ITEM_FORMS,
  lockedHeldItemIds,
  resolveHeldItemForm,
  resolveHeldItemFormMoves,
} from "./held-item-forms";

describe("held-item forms", () => {
  it("resolves Giratina holding the Griseous Orb to its Origin Forme", () => {
    expect(resolveHeldItemForm("giratina", HeldItemId.GriseousOrb)).toBe("giratina-origin");
  });

  it("resolves Arceus to the form of its Plate, Pixie Plate included", () => {
    expect(resolveHeldItemForm("arceus", HeldItemId.FlamePlate)).toBe("arceus-fire");
    expect(resolveHeldItemForm("arceus", HeldItemId.PixiePlate)).toBe("arceus-fairy");
  });

  it.each([
    ["genesect", HeldItemId.BurnDrive, "genesect-burn"],
    ["silvally", HeldItemId.FairyMemory, "silvally-fairy"],
    ["dialga", HeldItemId.AdamantCrystal, "dialga-origin"],
    ["palkia", HeldItemId.LustrousGlobe, "palkia-origin"],
    ["zacian", HeldItemId.RustedSword, "zacian-crowned"],
    ["zamazenta", HeldItemId.RustedShield, "zamazenta-crowned"],
    ["ogerpon", HeldItemId.WellspringMask, "ogerpon-wellspring"],
    ["ogerpon", HeldItemId.HearthflameMask, "ogerpon-hearthflame"],
    ["ogerpon", HeldItemId.CornerstoneMask, "ogerpon-cornerstone"],
  ])("resolves %s holding %s to %s", (speciesId, itemId, formId) => {
    expect(resolveHeldItemForm(speciesId, itemId)).toBe(formId);
  });

  it("leaves Dialga and Palkia as they are under their Orb", () => {
    expect(resolveHeldItemForm("dialga", HeldItemId.AdamantOrb)).toBe("dialga");
    expect(resolveHeldItemForm("palkia", HeldItemId.LustrousOrb)).toBe("palkia");
  });

  it("trades Tête de Fer for the crowned form's own move, nothing else", () => {
    const moves = ["play-rough", "iron-head"];
    expect(resolveHeldItemFormMoves("zacian", HeldItemId.RustedSword, moves)).toEqual([
      "play-rough",
      "behemoth-blade",
    ]);
    expect(resolveHeldItemFormMoves("zamazenta", HeldItemId.RustedShield, moves)).toEqual([
      "play-rough",
      "behemoth-bash",
    ]);
    expect(resolveHeldItemFormMoves("zacian", HeldItemId.Leftovers, moves)).toEqual(moves);
    expect(resolveHeldItemFormMoves("zacian", HeldItemId.RustedShield, moves)).toEqual(moves);
  });

  it("keeps the species without its form item", () => {
    expect(resolveHeldItemForm("arceus", HeldItemId.Leftovers)).toBe("arceus");
    expect(resolveHeldItemForm("giratina", undefined)).toBe("giratina");
    expect(resolveHeldItemForm("pikachu", HeldItemId.FlamePlate)).toBe("pikachu");
  });

  it("locks every form item to its species only", () => {
    expect(lockedHeldItemIds("giratina")).toEqual([HeldItemId.GriseousOrb]);
    expect(lockedHeldItemIds("arceus")).toHaveLength(17);
    expect(lockedHeldItemIds("genesect")).toHaveLength(4);
    expect(lockedHeldItemIds("silvally")).toHaveLength(17);
    expect(lockedHeldItemIds("pikachu")).toEqual([]);
  });

  it("loads one battle definition per form, outside the roster", () => {
    const data = loadData();
    const formIds = new Set(HELD_ITEM_FORMS.map((form) => form.formId));

    const loaded = data.forms.map((form) => form.id);
    expect(new Set(loaded).size).toBe(loaded.length);
    expect([...formIds].filter((formId) => !loaded.includes(formId))).toEqual([]);
    expect(data.pokemon.some((pokemon) => formIds.has(pokemon.id))).toBe(false);
    const origin = data.forms.find((form) => form.id === "giratina-origin");
    expect(origin?.abilityId).toBe("levitate");
    expect(origin?.baseStats.attack).toBe(120);
    expect(data.forms.find((form) => form.id === "arceus-ghost")?.types).toEqual(["ghost"]);
    const crowned = data.forms.find((form) => form.id === "zacian-crowned");
    expect(crowned?.types).toEqual(["fairy", "steel"]);
    expect(crowned?.baseStats).toMatchObject({ attack: 150, defense: 115, speed: 148 });
    expect(crowned?.weight).toBe(355);
    const cornerstone = data.forms.find((form) => form.id === "ogerpon-cornerstone");
    expect(cornerstone?.types).toEqual(["grass", "rock"]);
    expect(cornerstone?.abilityId).toBe("sturdy");
  });
});
