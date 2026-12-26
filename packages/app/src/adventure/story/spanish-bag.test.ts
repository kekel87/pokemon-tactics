import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Language, setLanguage } from "../../i18n";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { ALOLA_ES } from "./alola-text";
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
    const departures = [
      story("travel.first"),
      story("travel.firstObedient"),
      ...Object.entries(ALOLA_ES).flatMap(([key, text]) => (key.includes("travel") ? [text] : [])),
    ];

    expect(departures.filter((text) => /bolsa/i.test(text))).toEqual([]);
    expect(departures.some((text) => text.includes("tu mochila"))).toBe(true);
  });
});
