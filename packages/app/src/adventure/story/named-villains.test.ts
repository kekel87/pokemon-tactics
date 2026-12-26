import { AdventureRegionId, type AdventureTrainer } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Language, setLanguage } from "../../i18n";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import * as store from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { REGIONS } from "./regions";
import { leaderSpeech } from "./story-lines";
import { fightsAlone } from "./trainer-groups";

/** Les chefs de Team, et Timmy : un personnage que l'histoire suit, jamais un dresseur de passage. */
const hasStory = (trainer: AdventureTrainer): boolean =>
  (trainer.kind === "rocket" && fightsAlone(trainer)) || trainer.classId === "wally";

function silentIn(regionId: AdventureRegionId, language: Language): string[] {
  setLanguage(language);
  return REGIONS[regionId].trainers
    .filter(hasStory)
    .flatMap((trainer) =>
      (["intro", "won"] as const)
        .filter((part) => leaderSpeech(trainer, part) === null)
        .map((part) => `${trainer.id}.${part}`),
    );
}

describe("the villains' chiefs, and Wally", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
    vi.spyOn(store, "requireAdventure").mockReturnValue(buildTestSave("kanto-fini"));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setLanguage("fr");
    vi.unstubAllGlobals();
  });

  it.each<AdventureRegionId>([
    AdventureRegionId.Kanto,
    AdventureRegionId.Johto,
    AdventureRegionId.Hoenn,
    AdventureRegionId.Sinnoh,
    AdventureRegionId.Kalos,
  ])("speak before and after each battle in %s", (regionId) => {
    expect(REGIONS[regionId].trainers.some(hasStory)).toBe(true);
    for (const language of ["fr", "en", "es"] as const) {
      expect(silentIn(regionId, language)).toEqual([]);
    }
  });
});
