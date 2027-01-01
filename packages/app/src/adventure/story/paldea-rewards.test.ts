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
        "walking-wake": ["paldea-way-home", 75],
        "iron-leaves": ["paldea-way-home", 75],
        "raging-bolt": ["paldea-way-home", 75],
        "gouging-fire": ["paldea-way-home", 75],
        munkidori: ["paldea-hall-of-fame", 70],
        fezandipiti: ["paldea-hall-of-fame", 70],
        ogerpon: ["paldea-hall-of-fame", 70],
        "ursaluna-bloodmoon": ["paldea-hall-of-fame", 70],
      });
      expect(gifts).toEqual({ koraidon: ["paldea-way-home", 68] });
    },
  );
});
