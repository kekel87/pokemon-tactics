import { KALOS_REGION } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";

/** L'étape de la trame après laquelle chaque Pokémon unique s'ouvre, avec son niveau. */
const LEGENDS_AFTER = {
  xerneas: ["kalos-headquarters-cleared", 50],
  zygarde: ["kalos-hall-of-fame", 70],
  mewtwo: ["kalos-hall-of-fame", 70],
};

/** L'oiseau de Kanto que chaque starter fait venir après la Ligue. */
const BIRD_OF = { chespin: "articuno", fennekin: "zapdos", froakie: "moltres" };

describe("Kalos, one-time Pokemon and gifts (plan 330)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(Object.entries(BIRD_OF))(
    "%s: every legendary fight and every gift opens on the way",
    async (starter, bird) => {
      const { legends, gifts } = await playForRewards(KALOS_REGION, starter);

      expect(legends).toEqual({ ...LEGENDS_AFTER, [bird]: ["kalos-hall-of-fame", 70] });
      expect(gifts).toEqual({
        bulbasaur: ["kalos-sycamore-lumiose-city", 10],
        tyrunt: ["kalos-glittering-freed", 20],
        lucario: ["kalos-mega-scene", 32],
        lapras: ["kalos-korrina-geosenge-town", 30],
      });
    },
  );
});
