import { getPokemonName, MEGA_RING } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLanguage, setLanguage } from "../../i18n";
import { ScreenDirection } from "../../input/input-router";
import { createDocumentStub, ElementStub } from "../../testing/dom-stub";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { openMovePickerModal } from "../../ui/team/MovePickerModal";
import { createOwnedPokemon } from "../campaign/adventure-save";
import { requireAdventure, startAdventure, updateAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { AdventurePanels } from "./adventure-panels";
import { REGIONS } from "./regions";
import { itemName, story } from "./story-text";
import { KeyItem } from "./storyline";

vi.mock("../../ui/team/MovePickerModal", () => ({ openMovePickerModal: vi.fn() }));

function openPanels(edit: (save: ReturnType<typeof buildTestSave>) => void = () => undefined) {
  const save = buildTestSave("apres-labo");
  edit(save);
  startAdventure(save);
  const host = new ElementStub("div", { activeElement: null });
  const travelled: string[] = [];
  const panels = new AdventurePanels(host as unknown as HTMLElement, {
    exportSave: () => undefined,
    quit: () => undefined,
    evolve: () => undefined,
    travel: (region) => travelled.push(region),
    placeName: (nodeId) => nodeId,
  });
  const root = panels.element as unknown as ElementStub;
  const click = (testId: string): void => {
    const button = root.byTestId(testId)[0];
    if (button === undefined) {
      throw new Error(`no control "${testId}"`);
    }
    button.click();
  };
  panels.team();
  const openPocket = (category: string): void =>
    root
      .byTestId("adv-bag-tab")
      .find(({ dataset }) => dataset.category === category)
      ?.click();
  return { panels, root, click, openPocket, travelled };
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

    expect(root.byTestId("adv-tab-bag")).toHaveLength(1);
    expect(root.byTestId("adv-tab-pokedex")).toHaveLength(0);
  });

  it("offers the Pokédex entry once received", () => {
    const { root } = openPanels(givePokedex);

    expect(root.byTestId("adv-tab-pokedex")[0]?.textContent).toBe(story("menu.pokedex"));
  });

  it("opens the world map with the first League, and flies to the region picked", () => {
    expect(openPanels().root.byTestId("adv-tab-world")).toHaveLength(0);
    const { panels, root, click, travelled } = openPanels((save) => {
      save.flags.push(REGIONS.kanto.story.championFlag);
    });

    click("adv-tab-world");
    const regions = Object.keys(REGIONS);
    expect(regions.every((id) => root.byTestId(`adv-world-${id}`).length === 1)).toBe(true);
    click("adv-world-kanto");
    expect(panels.isOpen).toBe(false);
    expect(travelled).toEqual([]);

    panels.world();
    click("adv-world-galar");
    expect(panels.isOpen).toBe(false);
    expect(travelled).toEqual(["galar"]);
  });

  it.each([["adv-team-train", "adv-settings-cancel"]])(
    "goes back from %s to the same Pokémon in the team, then closes",
    (entry, back) => {
      const { panels, root, click } = openPanels((save) => {
        save.flags.push(REGIONS.kanto.story.championFlag);
        save.team.push(createOwnedPokemon(save, "pidgey", 24));
      });
      click("adv-tab-team");
      root.byTestId("adv-team-slot")[1]?.click();
      click(entry);
      expect(root.byTestId(back)).toHaveLength(1);
      panels.cancel();

      expect(document.activeElement).toBe(root.byTestId(entry)[0]);
      expect(root.byTestId("adv-team-slot")[1]?.dataset.state).toBe("active");
      panels.cancel();
      expect(panels.isOpen).toBe(false);
    },
  );

  it("keeps the row of a Mega Stone just bought, with nothing left to buy on it", () => {
    const { panels, root } = openPanels((save) => {
      save.money = 25_000;
    });
    const bought: string[] = [];
    panels.shop([], ["gengarite", "lucarionite"], {
      buy: () => "",
      buyMegaStone: (stone) => {
        bought.push(stone);
        updateAdventure((save) => save.keyItems.push(stone));
        return "";
      },
    });
    const buttons = () => root.byTestId("adv-shop-buy");
    buttons()[0]?.click();

    expect(bought).toEqual(["gengarite"]);
    expect(buttons().map(({ disabled }) => disabled)).toEqual([true, false]);
  });

  it("sells the TMs the team can learn first, then all, and each only once", () => {
    const { panels, root } = openPanels((save) => {
      save.money = 200_000;
    });
    const bought: string[] = [];
    panels.machines({
      buyMachine: (moveId) => {
        bought.push(moveId);
        updateAdventure((save) => {
          save.machines = [...(save.machines ?? []), moveId];
        });
        return "";
      },
    });
    const rows = () => root.byTestId("adv-machine");
    const forTeam = rows().length;
    rows()[0]?.click();
    rows()[0]?.click();

    expect(bought).toHaveLength(1);
    expect(rows()[0]?.textContent).toContain(story("machines.owned"));
    root.byTestId("adv-machines-tab")[1]?.click();
    expect(rows().length).toBeGreaterThan(forTeam);
  });

  it("keeps the Pokédex out of the key items", () => {
    const { root, click, openPocket } = openPanels(givePokedex);

    click("adv-tab-bag");
    openPocket("keyItems");

    expect(root.byTestId("adventure-bag")[0]?.textContent).toBe(` ${story("panel.empty")}`.trim());
  });

  it("opens the Pokédex on the region's generation, and tells what is known of each Pokémon", () => {
    const { root, click } = openPanels((save) => {
      givePokedex(save);
      save.seen = ["bulbasaur", "pidgey"];
      save.caught = ["bulbasaur"];
      save.team = [];
    });

    click("adv-tab-pokedex");

    const tiles = root.byTestId("adventure-pokedex")[0]?.children ?? [];
    const read = (dexNumber: number) => {
      const tile = tiles[dexNumber - 1];
      return {
        label: tile?.ariaLabel,
        portrait: tile?.children.some((child) => child.tagName === "img"),
      };
    };
    expect(tiles).toHaveLength(151);
    expect(read(1)).toEqual({
      label: `001 ${getPokemonName("bulbasaur", getLanguage())}, ${story("panel.caught")}`,
      portrait: true,
    });
    expect(read(16)).toEqual({
      label: `016 ${getPokemonName("pidgey", getLanguage())}, ${story("pokedex.seen")}`,
      portrait: true,
    });
    expect(read(151)).toEqual({ label: `151 ???, ${story("pokedex.notMet")}`, portrait: false });
    expect(root.textContent).toContain(story("panel.pokedex", { seen: 2, caught: 1, total: 151 }));
  });

  it("filters the Pokédex by generation and by what is left to catch", () => {
    const { root, click } = openPanels((save) => {
      givePokedex(save);
      save.seen = ["bulbasaur", "pidgey", "chikorita"];
      save.caught = ["bulbasaur"];
      save.team = [];
    });
    click("adv-tab-pokedex");
    const press = (family: string, key: string, value: string): void =>
      root
        .byTestId(family)
        .find(({ dataset }) => dataset[key] === value)
        ?.click();
    const listed = () => root.byTestId("adv-pokedex-entry").map(({ ariaLabel }) => ariaLabel);

    press("adv-dex-filter", "filter", "missing");
    expect(listed()).toHaveLength(150);
    expect(listed()).toContain(
      `016 ${getPokemonName("pidgey", getLanguage())}, ${story("pokedex.seen")}`,
    );
    press("adv-dex-generation", "generation", "2");
    expect(listed()[0]).toBe(
      `152 ${getPokemonName("chikorita", getLanguage())}, ${story("pokedex.seen")}`,
    );
    press("adv-dex-filter", "filter", "caught");
    expect(listed()).toEqual([]);
    expect(root.byTestId("adventure-pokedex")[0]?.textContent).toContain(story("panel.empty"));
  });

  it("uses a Potion from the bag on the Pokémon that needs it, and only on that one", () => {
    const { root, click } = openPanels((save) => {
      const [first] = save.team;
      if (first === undefined) {
        throw new Error("the test save has a team");
      }
      save.team.push({ ...first, uid: "hurt", currentHp: 1 });
      save.bag = { potion: 2 };
    });
    click("adv-tab-bag");
    const team = () => root.byTestId("adv-bag-pokemon");
    expect(team().map(({ dataset }) => dataset.state)).toEqual(["useless", "helped"]);

    team()[1]?.click();

    const { bag, team: owned } = requireAdventure();
    expect(bag.potion).toBe(1);
    expect(owned[1]?.currentHp).toBeGreaterThan(1);
  });

  it("keeps the arrows inside the open panel", () => {
    const { panels, root, click } = openPanels(givePokedex);
    const retour = new ElementStub("button", { activeElement: null });
    retour.box = { left: 0, right: 80, top: 0, bottom: 30 };
    const screen = new ElementStub("div", { activeElement: null });
    screen.append(retour, root);
    vi.stubGlobal(
      "document",
      createDocumentStub(() => screen),
    );
    click("adv-tab-pokedex");
    const close = root.byTestId("adv-panel-close")[0] as ElementStub;
    for (const tab of root
      .descendants()
      .filter(({ dataset }) => /^adv-(tab|dex)-/.test(dataset.testid ?? ""))) {
      tab.box = { left: 900, right: 950, top: 80, bottom: 110 };
    }
    close.box = { left: 500, right: 550, top: 80, bottom: 110 };
    const tiles = root.byTestId("adv-pokedex-entry");
    const first = tiles[0] as ElementStub;
    for (const tile of tiles.slice(1)) {
      tile.box = { left: 100, right: 200, top: 900, bottom: 1010 };
    }
    first.box = { left: 100, right: 200, top: 120, bottom: 230 };
    retour.dataset.testid = "screen-back";
    const focused: (string | undefined)[] = [];
    for (const control of [retour, close, first]) {
      control.focus = () => {
        focused.push(control.dataset.testid);
      };
    }
    vi.stubGlobal("document", {
      ...createDocumentStub(() => screen),
      activeElement: first,
    });

    panels.focusMove(ScreenDirection.Left);
    panels.focusMove(ScreenDirection.Up);

    expect(focused).toEqual(["adv-panel-close"]);
  });

  it("closes the Pokédex with its header button", () => {
    const { panels, root, click } = openPanels(givePokedex);
    click("adv-tab-pokedex");
    expect(root.byTestId("adv-panel-close")).toHaveLength(1);

    click("adv-panel-close");

    expect(panels.isOpen).toBe(false);
    expect(root.children).toHaveLength(0);
  });

  it("shows each Mega Stone once, in its own part of the bag, and lets Charizard switch", () => {
    const { root, click, panels, openPocket } = openPanels((save) => {
      const [first] = save.team;
      if (first !== undefined) {
        first.species = "charizard";
      }
      save.keyItems.push(MEGA_RING, "charizardite-x", "charizardite-y");
    });
    click("adv-tab-bag");
    openPocket("megaStones");
    expect(
      root.byTestId("adventure-bag")[0]?.textContent.split(itemName("charizardite-x")),
    ).toHaveLength(2);

    panels.team();
    click("adv-tab-team");
    const carried = () => root.byTestId("adv-mega-stone")[0]?.textContent.trim();
    expect(carried()).toMatch(new RegExp(`^${itemName("charizardite-x")}`));
    click("adv-team-stone");
    expect(carried()).toMatch(new RegExp(`^${itemName("charizardite-y")}`));
  });

  it("separates the thousands of the money so that the game font shows the gap", () => {
    setLanguage("fr");
    const { root, click } = openPanels((save) => {
      save.money = 70000;
    });

    click("adv-tab-bag");

    expect(root.textContent).toContain("70\u00a0000");
  });
});

describe("moving a Pokémon in the team and the PC", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
    vi.stubGlobal("document", createDocumentStub());
    vi.stubGlobal("HTMLElement", ElementStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const openWith = (box: readonly string[]) => {
    const opened = openPanels((save) => {
      save.team = ["pikachu", "pidgey"].map((species) => createOwnedPokemon(save, species, 20));
      save.box = box.map((species) => createOwnedPokemon(save, species, 20));
    });
    const species = (list: "team" | "box") =>
      requireAdventure()[list].map((pokemon) => pokemon.species);
    return { ...opened, species };
  };

  it("holds one with « Déplacer », then puts it where the next place is chosen", () => {
    const { root, click, species } = openWith(["geodude"]);
    click("adv-tab-box");
    root.byTestId("adv-team-slot")[0]?.click();
    click("adv-team-hold");
    expect(root.byTestId("adv-team-slot")[0]?.dataset.held).toBe("true");
    root.byTestId("adv-box-slot")[0]?.click();

    expect(species("team")).toEqual(["geodude", "pidgey"]);
    expect(species("box")).toEqual(["pikachu"]);
  });

  it("filters the PC by type, and moves the one that is shown", () => {
    const { root, click, species } = openWith(["geodude", "squirtle", "bulbasaur"]);
    click("adv-tab-box");
    expect(root.byTestId("adv-box-slot")).toHaveLength(3);
    root
      .byTestId("adv-box-type")
      .find(({ dataset }) => dataset.type === "water")
      ?.click();
    expect(root.byTestId("adv-box-slot")).toHaveLength(1);
    root.byTestId("adv-box-slot")[0]?.click();
    click("adv-team-send");

    expect(species("team")).toEqual(["pikachu", "pidgey", "squirtle"]);
    expect(species("box")).toEqual(["geodude", "bulbasaur"]);
  });

  it("releases one from the PC once confirmed, never a favorite nor one of the team", () => {
    const { root, click, species } = openWith(["geodude", "squirtle"]);
    click("adv-tab-box");
    root.byTestId("adv-team-slot")[0]?.click();
    expect(root.byTestId("adv-release")).toHaveLength(0);

    root.byTestId("adv-box-slot")[0]?.click();
    click("adv-favorite");
    expect(root.byTestId("adv-release")[0]?.disabled).toBe(true);
    click("adv-favorite");
    click("adv-release");
    expect(document.activeElement).toBe(root.byTestId("adv-release-cancel")[0]);
    expect(species("box")).toEqual(["geodude", "squirtle"]);
    click("adv-release-confirm");

    expect(species("box")).toEqual(["geodude"]);
  });

  it("puts the held one back with cancel, and keeps the screen open", () => {
    const { panels, click, root, species } = openWith([]);
    click("adv-tab-team");
    click("adv-team-hold");
    panels.cancel();
    root.byTestId("adv-team-slot")[1]?.click();

    expect(panels.isOpen).toBe(true);
    expect(species("team")).toEqual(["pikachu", "pidgey"]);
  });

  it("does not send the last standing Pokémon to the PC", () => {
    const { root, click } = openWith([]);
    updateAdventure((save) => {
      for (const pokemon of save.team.slice(1)) {
        pokemon.currentHp = 0;
      }
    });
    click("adv-tab-team");

    expect(root.byTestId("adv-team-send")[0]?.disabled).toBe(true);
    root.byTestId("adv-team-slot")[1]?.click();
    expect(root.byTestId("adv-team-send")[0]?.disabled).toBe(false);
  });

  it("goes round the full screens with the tab buttons, never from a window", () => {
    const { panels, root } = openPanels(givePokedex);
    panels.shop([], [], { buy: () => "", buyMegaStone: () => "" });
    panels.cycleTab(1);
    expect(root.byTestId("adv-tab-team")).toHaveLength(0);
    panels.team();
    panels.cycleTab(-1);
    expect(root.byTestId("adventure-pokedex")).toHaveLength(1);
    panels.cycleTab(1);
    expect(root.byTestId("adv-team-slot")).toHaveLength(6);
  });
});

describe("the team builder on a Pokémon of the Adventure", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
    vi.stubGlobal("document", createDocumentStub());
    vi.stubGlobal("HTMLElement", ElementStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const withStatPoints = (save: ReturnType<typeof buildTestSave>): void => {
    save.flags.push(REGIONS.kanto.story.championFlag);
    save.money = 5000;
  };
  const spread = (root: ElementStub, points: number): void => {
    const slider = root.byTestId("pokemon-edit-sp-slider")[0];
    if (slider === undefined) {
      throw new Error("no slider");
    }
    slider.value = String(points);
    slider.dispatch("input");
  };
  const total = (root: ElementStub) => root.byTestId("adv-editor-price")[0]?.textContent;

  it("offers to train only once a region is finished, but always opens the moves", () => {
    const { root, click } = openPanels((save) => {
      save.team = [createOwnedPokemon(save, "pikachu", 20)];
    });
    expect(root.byTestId("adv-team-train")).toHaveLength(0);

    click("pokemon-edit-move-row");
    const offered = vi.mocked(openMovePickerModal).mock.lastCall?.[0].offered;
    expect(
      offered?.some(({ isOpen, source }) => isOpen && source === story("moves.fromLevel")),
    ).toBe(true);
    const taught = offered?.filter(
      ({ source, note }) => source === story("moves.fromTutor") && note !== story("moves.known"),
    );
    expect(taught?.length).toBeGreaterThan(0);
    expect(taught?.some(({ isOpen }) => isOpen)).toBe(false);
    expect(root.byTestId("adv-editor")).toHaveLength(1);
    expect(root.textContent).toContain(story("settings.lockedOne"));
    expect(root.byTestId("pokemon-edit-sp-slider")).toHaveLength(0);
  });

  it("changes in place: the team and the tabs stay, another Pokémon gives up", () => {
    const { root, click } = openPanels((save) => {
      withStatPoints(save);
      save.team.push(createOwnedPokemon(save, "pidgey", 24));
    });
    click("adv-team-train");
    expect(root.byTestId("adv-tab-team")).toHaveLength(1);
    expect(root.byTestId("adv-team-slot").length).toBeGreaterThan(1);
    root.byTestId("adv-team-slot")[1]?.click();

    expect(root.byTestId("adv-editor")).toHaveLength(0);
  });

  it("follows the price, and pays only once applied", () => {
    const { root, click } = openPanels(withStatPoints);
    click("adv-team-train");
    expect(total(root)).toBe(story("settings.total", { price: 0 }));
    spread(root, 8);
    expect(total(root)).toBe(story("settings.total", { price: 1600 }));
    expect(requireAdventure().money).toBe(5000);
    click("adv-settings-apply");

    expect(requireAdventure().team[0]?.statSpread).toEqual({ hp: 8 });
    expect(requireAdventure().money).toBe(3400);
    expect(root.byTestId("adv-editor")).toHaveLength(0);
  });

  it("says how much is missing, and applies nothing", () => {
    const { root, click } = openPanels(withStatPoints);
    click("adv-team-train");
    spread(root, 32);
    expect(total(root)).toBe(story("settings.missing", { price: 6400, missing: 1400 }));
    click("adv-settings-apply");

    expect(requireAdventure().money).toBe(5000);
    expect(root.byTestId("adv-editor")).toHaveLength(1);
  });

  it("gives everything up on Escape, before closing", () => {
    const { panels, root, click } = openPanels(withStatPoints);
    click("adv-team-train");
    spread(root, 8);
    panels.cancel();

    expect(root.byTestId("adv-editor")).toHaveLength(0);
    expect(requireAdventure().team[0]?.statSpread ?? {}).toEqual({});
    panels.cancel();
    expect(panels.isOpen).toBe(false);
  });
});
