import { ALOLA_REGION } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";

const LEAGUE = "alola-hall-of-fame";

describe("Alola, one-time Pokemon and gifts (plan 331)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(["rowlet", "litten", "popplio"])(
    "%s: every legendary fight and every gift opens on the way",
    async (starter) => {
      const { legends, gifts } = await playForRewards(ALOLA_REGION, starter);

      expect(legends).toEqual({
        solgaleo: ["alola-ultra-space", 55],
        lunala: [LEAGUE, 55],
        "tapu-koko": [LEAGUE, 60],
        "tapu-lele": [LEAGUE, 60],
        "tapu-bulu": [LEAGUE, 60],
        "tapu-fini": [LEAGUE, 60],
        nihilego: [LEAGUE, 55],
        buzzwole: [LEAGUE, 65],
        xurkitree: [LEAGUE, 65],
        kartana: [LEAGUE, 60],
        guzzlord: [LEAGUE, 70],
        necrozma: [LEAGUE, 75],
        pheromosa: [LEAGUE, 60],
        celesteela: [LEAGUE, 65],
        stakataka: [LEAGUE, 60],
        blacephalon: [LEAGUE, 60],
        poipole: [LEAGUE, 40],
      });
      expect(gifts).toEqual({
        eevee: ["leader-hala", 1],
        cranidos: ["alola-trial-kiawe", 15],
        porygon: ["alola-lillie-taken", 30],
        aerodactyl: ["alola-aether-raid", 40],
        "type-null": [LEAGUE, 40],
        cosmog: [LEAGUE, 5],
      });
    },
  );
});
