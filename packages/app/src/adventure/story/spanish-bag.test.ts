import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Language, setLanguage } from "../../i18n";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { story } from "./story-text";

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
});

afterEach(() => {
  setLanguage(Language.French);
  vi.unstubAllGlobals();
});

describe("the bag in Spanish", () => {
  it("keeps the name of its menu when the player leaves for another region", () => {
    setLanguage(Language.Spanish);
    expect(story("travel.first")).toContain("tu mochila");
  });
});
