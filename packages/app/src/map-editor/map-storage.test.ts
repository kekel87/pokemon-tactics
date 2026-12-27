import { createFlatMap } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../testing/local-storage-stub";
import {
  identityToSave,
  isMapSaved,
  listSavedMaps,
  loadDraft,
  saveDraft,
  savedMapText,
  saveMap,
} from "./map-storage";

const DRAFT_KEY = "pokemon-tactics:map-draft";
const MAP = createFlatMap({ id: "plage", name: "Plage", width: 6, height: 6, blockId: "sand" });

describe("map storage", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("gives back the draft it kept", () => {
    expect(saveDraft(MAP, null)).toBe(true);
    expect(loadDraft()).toEqual({ map: MAP, knownText: null });
  });

  it("goes on without a storage the browser refuses", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("localStorage", undefined);
    expect(listSavedMaps()).toEqual([]);
    expect(saveDraft(MAP, null)).toBe(false);
  });

  it("moves an unreadable draft to the saved maps, once", () => {
    localStorage.setItem(DRAFT_KEY, "{ coupé");
    expect(loadDraft()).toBeNull();
    expect(loadDraft()).toBeNull();
    expect(listSavedMaps().map(({ text }) => text)).toEqual(["{ coupé"]);
  });

  it("saves over its own version, and beside another tab's", () => {
    saveMap(MAP);
    const knownText = savedMapText(MAP.id);
    const mine = { ...MAP, name: "Ma plage" };
    expect(identityToSave(mine, knownText)).toEqual({
      id: MAP.id,
      name: "Ma plage",
      isApart: false,
    });

    const theirs = { ...MAP, decorations: [{ kind: "tree", x: 1, y: 1 }] } as const;
    saveMap(theirs);
    const { id, name, isApart } = identityToSave(MAP, knownText);
    expect({ name, isApart }).toEqual({ name: "Plage 2", isApart: true });
    saveMap({ ...MAP, id, name });
    expect(isMapSaved(theirs)).toBe(true);
  });

  it("remembers with the draft which version it started from", () => {
    saveMap(MAP);
    const knownText = savedMapText(MAP.id);
    saveDraft({ ...MAP, name: "Dune" }, knownText);
    saveMap({ ...MAP, name: "Mer" });
    expect(loadDraft()?.knownText).toBe(knownText);
  });
});
