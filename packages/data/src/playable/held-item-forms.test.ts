import { HeldItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { loadData } from "../load-data";
import {
  baseSpeciesOfForm,
  HELD_ITEM_FORMS,
  lockedHeldItemIds,
  resolveHeldItemForm,
} from "./held-item-forms";

describe("held-item forms", () => {
  it("resolves Giratina holding the Griseous Orb to its Origin Forme", () => {
    expect(resolveHeldItemForm("giratina", HeldItemId.GriseousOrb)).toBe("giratina-origin");
  });

  it("resolves Arceus to the form of its Plate, Pixie Plate included", () => {
    expect(resolveHeldItemForm("arceus", HeldItemId.FlamePlate)).toBe("arceus-fire");
    expect(resolveHeldItemForm("arceus", HeldItemId.PixiePlate)).toBe("arceus-fairy");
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

  it("maps a form back to its species", () => {
    expect(baseSpeciesOfForm("arceus-water")).toBe("arceus");
    expect(baseSpeciesOfForm("arceus")).toBeUndefined();
  });

  it("loads one battle definition per form, outside the roster", () => {
    const data = loadData();
    const formIds = new Set(HELD_ITEM_FORMS.map((form) => form.formId));

    expect(data.forms.map((form) => form.id).sort()).toEqual([...formIds].sort());
    expect(data.pokemon.some((pokemon) => formIds.has(pokemon.id))).toBe(false);
    const origin = data.forms.find((form) => form.id === "giratina-origin");
    expect(origin?.abilityId).toBe("levitate");
    expect(origin?.baseStats.attack).toBe(120);
    expect(data.forms.find((form) => form.id === "arceus-ghost")?.types).toEqual(["ghost"]);
  });
});
