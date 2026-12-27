import { createFlatMap } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../testing/local-storage-stub";
import { listSavedMaps, loadDraft, saveDraft } from "./map-storage";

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
    expect(saveDraft(MAP)).toBe(true);
    expect(loadDraft()).toEqual(MAP);
  });

  it("goes on without a storage the browser refuses", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("localStorage", undefined);
    expect(listSavedMaps()).toEqual([]);
    expect(saveDraft(MAP)).toBe(false);
  });

  it("moves an unreadable draft to the saved maps, once", () => {
    localStorage.setItem(DRAFT_KEY, "{ coupé");
    expect(loadDraft()).toBeNull();
    expect(loadDraft()).toBeNull();
    expect(listSavedMaps().map(({ text }) => text)).toEqual(["{ coupé"]);
  });
});
