import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../testing/local-storage-stub";
// Loaded once outside the clock of the tests: the first reading takes seconds on a busy machine.
import "../i18n";
import "../settings";
import "../input/bindings-store";
import "../team/team-storage";
import "../team/last-selection";
import "./screen-persistence";

const refuse = () => {
  throw new DOMException("denied", "SecurityError");
};

/** The three ways a browser refuses: the property itself, every call, the writes alone. */
const REFUSALS: Record<string, () => void> = {
  "the access itself": () => {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get: refuse });
  },
  "every call": () => {
    const calls = { getItem: refuse, setItem: refuse, removeItem: refuse, key: refuse };
    vi.stubGlobal("localStorage", { ...calls, length: 0 });
  },
  "the writes": () => {
    vi.stubGlobal("localStorage", { ...createLocalStorageStub().storage, setItem: refuse });
  },
};

describe("game storage", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, "localStorage");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("writes to the browser as is, and leaves no trace of its probe", async () => {
    const { storage, entries } = createLocalStorageStub();
    vi.stubGlobal("localStorage", storage);
    const { isStorageWritable, readStored, removeStored, writeStoredOrHold } = await import(
      "./game-storage"
    );

    expect(isStorageWritable()).toBe(true);
    expect(entries.size).toBe(0);
    expect(writeStoredOrHold("pt-lang", "en")).toBe(true);
    expect([...entries]).toEqual([["pt-lang", "en"]]);
    expect(readStored("pt-lang")).toBe("en");
    removeStored("pt-lang");
    expect(entries.size).toBe(0);
  });

  describe.each(Object.entries(REFUSALS))("a browser refusing %s", (_, install) => {
    beforeEach(install);

    it("holds the text for the session, and never calls it saved", async () => {
      const { isStorageWritable, readStored, removeStored, storedKeys, writeStoredOrHold } =
        await import("./game-storage");

      expect(isStorageWritable()).toBe(false);
      expect(readStored("pt-lang")).toBeNull();
      expect(writeStoredOrHold("pt-lang", "en")).toBe(false);
      expect(readStored("pt-lang")).toBe("en");
      expect(storedKeys()).toEqual([]);
      removeStored("pt-lang");
      expect(readStored("pt-lang")).toBeNull();
    });

    it("lets language, settings, controls, teams and resume point work until the page closes", async () => {
      vi.stubGlobal("navigator", { languages: ["fr-FR"], language: "fr-FR" });
      const i18n = await import("../i18n");
      const settings = await import("../settings");
      const { initBindings } = await import("../input/bindings-store");
      const teams = await import("../team/team-storage");
      const lastSelection = await import("../team/last-selection");
      const screens = await import("./screen-persistence");

      i18n.initLanguage();
      i18n.setLanguage(i18n.Language.English);
      expect(i18n.detectLanguage()).toBe(i18n.Language.English);
      settings.initSettings();
      settings.updateSettings({ damagePreview: false });
      settings.initSettings();
      expect(settings.getSettings().damagePreview).toBe(false);
      expect(() => initBindings().reset()).not.toThrow();
      const team = { id: "a", name: "A", slots: [], createdAt: 1, updatedAt: 1 };
      expect(teams.saveTeam(team)).toBe(false);
      expect(teams.listTeams()).toEqual([team]);
      teams.deleteTeam("a");
      expect(teams.listTeams()).toEqual([]);
      lastSelection.saveLastSelectionEntry(0, "a");
      expect(lastSelection.loadLastSelection()).toEqual({ 0: "a" });
      expect(() => screens.saveCurrentScreen("settings")).not.toThrow();
      expect(screens.loadPersistedScreen()).toBeNull();
    });
  });

  it("still reads what a full browser holds, until a refused write takes over", async () => {
    const { storage, entries } = createLocalStorageStub();
    entries.set("pt-lang", "es");
    vi.stubGlobal("localStorage", { ...storage, setItem: refuse });
    const { readStored, writeStoredOrHold } = await import("./game-storage");

    expect(readStored("pt-lang")).toBe("es");
    writeStoredOrHold("pt-lang", "en");
    expect(readStored("pt-lang")).toBe("en");

    vi.stubGlobal("localStorage", storage);
    expect(writeStoredOrHold("pt-lang", "fr")).toBe(true);
    expect(entries.get("pt-lang")).toBe("fr");
    expect(readStored("pt-lang")).toBe("fr");
  });
});
