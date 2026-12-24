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
