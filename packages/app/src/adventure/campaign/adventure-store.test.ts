import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { createOwnedPokemon, newAdventureSave } from "./adventure-save";

const STORAGE_KEY = "pt-adventure-save";

describe("currentAdventure", () => {
  const { storage, entries } = createLocalStorageStub();

  beforeEach(() => {
    vi.resetModules();
    entries.clear();
    vi.stubGlobal("localStorage", storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fills the Pokédex of a save made before it existed", async () => {
    const save = newAdventureSave("Red");
    save.team.push(createOwnedPokemon(save, "bulbasaur", 5, () => 0));
    save.box.push(createOwnedPokemon(save, "pidgey", 3, () => 0));
    const { seen: _seen, caught: _caught, ...old } = save;
    entries.set(STORAGE_KEY, JSON.stringify(old));
    const { currentAdventure } = await import("./adventure-store");

    const loaded = currentAdventure();

    expect(loaded?.caught).toEqual(["bulbasaur", "pidgey"]);
    expect(loaded?.seen).toEqual(["bulbasaur", "pidgey"]);
  });

  it("opens a save made before the Pokédex, the wild Pokémon in sight and the pending moves", async () => {
    const save = newAdventureSave("Red");
    save.team.push(createOwnedPokemon(save, "bulbasaur", 5, () => 0));
    const { seen: _seen, caught: _caught, pendingMoves: _pendingMoves, ...old } = save;
    expect(old).not.toHaveProperty("wilds");
    entries.set(STORAGE_KEY, JSON.stringify(old));
    const { currentAdventure } = await import("./adventure-store");

    expect(currentAdventure()).toEqual({
      ...old,
      seen: ["bulbasaur"],
      caught: ["bulbasaur"],
      pendingMoves: [],
    });
  });

  it("leaves an unreadable save as it was", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    entries.set(STORAGE_KEY, "{broken");
    const { currentAdventure } = await import("./adventure-store");

    expect(currentAdventure()).toBeNull();
    expect(entries.get(STORAGE_KEY)).toBe("{broken");
  });
});

describe("onAdventureUnsaved", () => {
  const { storage, entries } = createLocalStorageStub();
  const full: Storage = {
    ...storage,
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError");
    },
  };

  beforeEach(() => {
    vi.resetModules();
    entries.clear();
    vi.spyOn(console, "error").mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("says nothing while the game is saved, then says once that it no longer is", async () => {
    vi.stubGlobal("localStorage", storage);
    const { onAdventureUnsaved, startAdventure, updateAdventure } = await import(
      "./adventure-store"
    );
    const tell = vi.fn();
    onAdventureUnsaved(tell);
    startAdventure(newAdventureSave("Red"));
    expect(tell).not.toHaveBeenCalled();

    vi.stubGlobal("localStorage", full);
    updateAdventure((save) => {
      save.money += 1;
    });
    updateAdventure((save) => {
      save.money += 1;
    });
    onAdventureUnsaved(tell);
    expect(tell).toHaveBeenCalledOnce();
  });

  it("tells the screen that comes after the refused save", async () => {
    vi.stubGlobal("localStorage", full);
    const { onAdventureUnsaved, startAdventure } = await import("./adventure-store");
    startAdventure(newAdventureSave("Red"));
    const tell = vi.fn();
    onAdventureUnsaved(tell);
    expect(tell).toHaveBeenCalledOnce();
  });
});

describe("onAdventureChanged", () => {
  const { storage } = createLocalStorageStub();

  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  it("says whether the storage took the game", async () => {
    const { onAdventureChanged, startAdventure } = await import("./adventure-store");
    const written: boolean[] = [];
    onAdventureChanged((_save, isWritten) => written.push(isWritten));

    vi.stubGlobal("localStorage", storage);
    startAdventure(newAdventureSave("Red"));
    const refuse = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    vi.stubGlobal("localStorage", { ...storage, setItem: refuse });
    startAdventure(newAdventureSave("Red"));

    expect(written).toEqual([true, false]);
  });
});
