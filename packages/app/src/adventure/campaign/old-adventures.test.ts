import { BICYCLE } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { removeStored } from "../../app/game-storage";
import { createLocalStorageStub, type LocalStorageStub } from "../../testing/local-storage-stub";
import johtoGame from "../../testing/old-saves/adventure-aventure-johto.json";
import kantoGame from "../../testing/old-saves/adventure-aventure-jouable.json";
import { loadAdventureSave, unreadableSaves, writeAdventureSave } from "./adventure-save";

const STORAGE_KEY = "pt-adventure-save";

/** Des parties écrites par les branches aventure-jouable et aventure-johto, au milieu de leur trame. */
describe("adventures saved by older versions", () => {
  let stub: LocalStorageStub;

  beforeEach(() => {
    stub = createLocalStorageStub();
    vi.stubGlobal("localStorage", stub.storage);
    // Sans stockage, un autre fichier de tests du même fil a pu laisser une partie en mémoire.
    removeStored(STORAGE_KEY);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["aventure-jouable", kantoGame],
    ["aventure-johto", johtoGame],
  ])("keep every field of a game from %s once written again", (_version, game) => {
    stub.entries.set(STORAGE_KEY, JSON.stringify(game));

    const loaded = loadAdventureSave();
    // Toutes deux ont passé la ville du magasin de vélos avant que la Bicyclette existe.
    expect(loaded).toMatchObject({ ...game, keyItems: [...game.keyItems, BICYCLE] });
    if (loaded !== null) {
      writeAdventureSave(loaded);
    }
    expect(loadAdventureSave()).toEqual(loaded);
    expect(unreadableSaves.list()).toEqual([]);
  });

  it("gain only the fields that did not exist yet", () => {
    stub.entries.set(STORAGE_KEY, JSON.stringify(kantoGame));

    const added = Object.keys(loadAdventureSave() ?? {}).filter((key) => !(key in kantoGame));
    expect(added.sort()).toEqual(["pendingMoves", "region"]);
  });
});
