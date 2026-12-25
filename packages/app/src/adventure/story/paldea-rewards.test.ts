import { PALDEA_REGION } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";

describe("Paldea, one-time Pokemon and gifts (plan 333)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(PALDEA_REGION.story.starters)(
    "%s: every legendary fight and every gift opens on the way",
    async (starter) => {
      const { legends, gifts } = await playForRewards(PALDEA_REGION, starter);

      expect(legends).toEqual({
        "ting-lu": ["paldea-hall-of-fame", 60],
        "chi-yu": ["paldea-hall-of-fame", 60],
      });
      expect(gifts).toEqual({ koraidon: ["paldea-way-home", 68] });
    },
  );
});
