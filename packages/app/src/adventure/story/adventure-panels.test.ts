import { getPokemonName } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLanguage } from "../../i18n";
import { createDocumentStub, ElementStub } from "../../testing/dom-stub";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { startAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { AdventurePanels } from "./adventure-panels";
import { itemName, story } from "./story-text";
import { KeyItem } from "./storyline";

function openPanels(edit: (save: ReturnType<typeof buildTestSave>) => void = () => undefined) {
  const save = buildTestSave("apres-labo");
  edit(save);
  startAdventure(save);
  const host = new ElementStub("div", { activeElement: null });
  const panels = new AdventurePanels(host as unknown as HTMLElement);
  const root = panels.element as unknown as ElementStub;
  const click = (testId: string): void => {
    const button = root.byTestId(testId)[0];
    if (button === undefined) {
      throw new Error(`no control "${testId}"`);
    }
    button.click();
  };
  panels.main({ exportSave: () => undefined, evolve: () => undefined });
  return { panels, root, click };
}

const givePokedex = (save: ReturnType<typeof buildTestSave>): void => {
  save.keyItems.push(KeyItem.Pokedex);
};

describe("adventure panels and the Pokédex", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
    vi.stubGlobal("document", createDocumentStub());
    vi.stubGlobal("HTMLElement", ElementStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("offers no Pokédex entry before the player receives it", () => {
    const { root } = openPanels();

    expect(root.byTestId("adv-menu-bag")).toHaveLength(1);
    expect(root.byTestId("adv-menu-pokedex")).toHaveLength(0);
  });

  it("offers the Pokédex entry once received", () => {
    const { root } = openPanels(givePokedex);

    expect(root.byTestId("adv-menu-pokedex")[0]?.textContent).toBe(story("menu.pokedex"));
  });

  it("keeps the Pokédex out of the bag, count line and item row alike", () => {
    const { root, click } = openPanels(givePokedex);

    click("adv-menu-bag");

    expect(root.textContent).not.toContain(itemName(KeyItem.Pokedex));
    expect(root.textContent).not.toContain(story("panel.keyItems"));
  });

  it("shows number only, name and portrait, or name, portrait and caught mark", () => {
    const { root, click } = openPanels((save) => {
      givePokedex(save);
      save.seen = ["bulbasaur", "pidgey"];
      save.caught = ["bulbasaur"];
      save.team = [];
    });

    click("adv-menu-pokedex");

    const tiles = root.byTestId("adventure-pokedex")[0]?.children ?? [];
    const read = (dexNumber: number) => {
      const tile = tiles[dexNumber - 1];
      return {
        text: tile?.textContent,
        portrait: tile?.children.some((child) => child.tagName === "img"),
      };
    };
    expect(tiles).toHaveLength(151);
    expect(read(1)).toEqual({
      text: `001  ${getPokemonName("bulbasaur", getLanguage())} ✓ ${story("panel.caught")}`,
      portrait: true,
    });
    expect(read(16)).toEqual({
      text: `016  ${getPokemonName("pidgey", getLanguage())}`,
      portrait: true,
    });
    expect(read(151)).toEqual({ text: "151  ???", portrait: false });
    expect(root.textContent).toContain(story("panel.pokedex", { seen: 2, caught: 1, total: 151 }));
  });

  it("closes the Pokédex with its header button", () => {
    const { panels, root, click } = openPanels(givePokedex);
    click("adv-menu-pokedex");
    expect(root.byTestId("adv-panel-close")).toHaveLength(1);

    click("adv-panel-close");

    expect(panels.isOpen).toBe(false);
    expect(root.children).toHaveLength(0);
  });
});
