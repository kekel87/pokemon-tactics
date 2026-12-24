import { describe, expect, it } from "vitest";
import itemsReference from "../../reference/items.json" with { type: "json" };
import { itemHandlers } from "../items/item-definitions";
import { getAllOpSets } from "./load-op-sets";

const straightQuotes = (text: string): string => text.replaceAll("’", "'");
/** Held items only: a vitamin called "Fer" is no citation of an item in "Mur de Fer". */
const HELD_ITEM_IDS: ReadonlySet<string> = new Set(itemHandlers.map((handler) => handler.id));
const FRENCH_NAMES = new Map(
  itemsReference
    .filter((item) => HELD_ITEM_IDS.has(item.id))
    .map((item) => [item.id, straightQuotes(item.names.fr)] as const),
);

/** The item the set was read with, named to say it was swapped. */
const REPLACED_ITEM = /à la place d[^.,]*|Objet du set d'origine : [^.]*/g;

/** Every item name, longest first ("Bandeau Choix" before "Bandeau"), then any misspelt berry. */
const CITED_ITEM = new RegExp(
  `(?<!\\p{L})(?:${[
    ...[...FRENCH_NAMES.values()]
      .sort((first, second) => second.length - first.length)
      .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    "Baie \\p{Lu}\\p{L}+",
  ].join("|")})(?!\\p{L})`,
  "gu",
);

function citedItems(notes: string): string[] {
  return straightQuotes(notes).replace(REPLACED_ITEM, "").match(CITED_ITEM) ?? [];
}

describe("notes of the builds", () => {
  it("find the items a note cites, but not the one it says was replaced", () => {
    expect(
      citedItems("La Baie Sailak amortit. Le Bandeau Choix, à la place des Restes. Baie Fausse."),
    ).toEqual(["Baie Sailak", "Bandeau Choix", "Baie Fausse"]);
    expect(citedItems("Séisme. Objet du set d'origine : Orbe Vie.")).toEqual([]);
  });

  it("cite no other item than the one held", () => {
    const mistaken = getAllOpSets().flatMap((opSet) => {
      const held = opSet.heldItemId === null ? null : FRENCH_NAMES.get(opSet.heldItemId);
      const others = citedItems(opSet.notes ?? "").filter((name) => name !== held);
      return others.length > 0 ? [`${opSet.id}: ${others.join(", ")}`] : [];
    });

    expect(mistaken).toEqual([]);
  });
});
