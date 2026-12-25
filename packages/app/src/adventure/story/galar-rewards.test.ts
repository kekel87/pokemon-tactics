import { GALAR_REGION } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";

describe("Galar, one-time Pokemon and gifts (plan 332)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(GALAR_REGION.story.starters)(
    "%s: every legendary fight and every gift opens on the way",
    async (starter) => {
      const { legends, gifts } = await playForRewards(GALAR_REGION, starter);

      expect(legends).toEqual({
        eternatus: ["galar-rose-stopped", 60],
        zacian: ["galar-hall-of-fame", 70],
      });
      expect(gifts).toEqual({
        toxel: ["leader-milo", 5],
        dracozolt: ["galar-vault-seen", 10],
        charmander: ["galar-hall-of-fame", 5],
        "type-null": ["galar-hall-of-fame", 50],
      });
    },
  );
});
