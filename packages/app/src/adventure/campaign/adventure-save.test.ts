import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import {
  ADVENTURE_TEAM_SIZE,
  createOwnedPokemon,
  importAdventureSave,
  loadAdventureSave,
  maxHpOf,
  migrateSave,
  newAdventureSave,
  receivePokemon,
  startingMoves,
  syncPokedex,
  writeAdventureSave,
} from "./adventure-save";

let stored: Map<string, string>;

beforeEach(() => {
  const { storage, entries } = createLocalStorageStub();
  stored = entries;
  vi.stubGlobal("localStorage", storage);
  vi.spyOn(console, "error").mockReturnValue(undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function saveWithStarter() {
  const save = newAdventureSave("Red");
  receivePokemon(
    save,
    createOwnedPokemon(save, "bulbasaur", 5, () => 0),
  );
  return save;
}

describe("the stored save", () => {
  it("comes back as it was written", () => {
    const save = saveWithStarter();
    writeAdventureSave(save);

    expect(loadAdventureSave()).toEqual(save);
  });

  it("is absent on a first visit", () => {
    expect(loadAdventureSave()).toBeNull();
  });

  it.each(["{ truncated", '{"version":1,"team":"none"}', '{"version":99}'])(
    "keeps a copy of an unreadable save before a new game overwrites it: %s",
    (text) => {
      stored.set("pt-adventure-save", text);

      expect(loadAdventureSave()).toBeNull();
      writeAdventureSave(newAdventureSave("Blue"));
      expect([...stored.values()]).toContain(text);
    },
  );

  it("survives a browser that refuses storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    });

    expect(loadAdventureSave()).toBeNull();
    expect(() => writeAdventureSave(newAdventureSave("Red"))).not.toThrow();
  });
});

describe("the import check", () => {
  it.each([
    ["not an object", 12],
    ["a newer version", { version: 99 }],
    ["a missing version", {}],
    ["a broken list", { version: 1, flags: "all" }],
    ["a broken pending move", { version: 1, pendingMoves: [null] }],
    ["a broken bag", { version: 1, bag: null }],
    ["an unknown species", { version: 1, team: [{ species: "missingno", level: 5, moveIds: [] }] }],
    ["a Pokémon without moves", { version: 1, box: [{ species: "bulbasaur", level: 5 }] }],
  ])("refuses %s", (_label, raw) => {
    expect(() => migrateSave(raw)).toThrow();
  });

  it("fills in what an older save didn't have yet", () => {
    const save = saveWithStarter();
    const { seen, caught, pendingMoves, ...older } = save;

    expect(migrateSave(older)).toEqual({ ...save, seen: [], caught: [], pendingMoves: [] });
  });

  it("gives the hand back when the file picker is cancelled", async () => {
    const listeners = new Map<string, () => void>();
    vi.stubGlobal("document", {
      createElement: () => ({
        addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
        click: () => listeners.get("cancel")?.(),
      }),
    });

    await expect(importAdventureSave()).resolves.toBeNull();
  });
});

describe("receiving a Pokémon", () => {
  it("gives a healthy one, with its own id and at least one move", () => {
    const save = newAdventureSave("Red");
    const [first, second] = [
      createOwnedPokemon(save, "poliwag", 5),
      createOwnedPokemon(save, "horsea", 5),
    ];

    expect(first.uid).not.toBe(second.uid);
    expect(first.currentHp).toBe(maxHpOf(first));
    expect(startingMoves("poliwag", 1).length).toBeGreaterThan(0);
  });

  it("sends the seventh to the PC", () => {
    const save = newAdventureSave("Red");
    const sentToBox = Array.from({ length: ADVENTURE_TEAM_SIZE + 1 }, () =>
      receivePokemon(save, createOwnedPokemon(save, "pidgey", 3)),
    );

    expect(sentToBox).toEqual([false, false, false, false, false, false, true]);
    expect(save.team).toHaveLength(ADVENTURE_TEAM_SIZE);
    expect(save.box).toHaveLength(1);
  });

  it("enters the Pokédex once, seen and caught, from the PC too", () => {
    const save = saveWithStarter();
    save.box.push(createOwnedPokemon(save, "pidgey", 3), createOwnedPokemon(save, "pidgey", 4));
    syncPokedex(save);
    syncPokedex(save);

    expect(save.caught).toEqual(["bulbasaur", "pidgey"]);
    expect(save.seen).toEqual(["bulbasaur", "pidgey"]);
  });
});
