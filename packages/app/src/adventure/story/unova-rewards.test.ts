import { UNOVA_REGION } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";

/** L'étape de la trame après laquelle chaque Pokémon unique s'ouvre, avec son niveau. */
const LEGENDS_AFTER = {
  zoroark: ["leader-burgh", 25],
  victini: ["leader-burgh", 15],
  cobalion: ["unova-surf", 42],
  virizion: ["unova-surf", 42],
  tornadus: ["leader-drayden", 40],
  terrakion: ["leader-drayden", 42],
  reshiram: ["unova-hall-of-fame", 50],
  volcarona: ["unova-hall-of-fame", 70],
  kyurem: ["unova-hall-of-fame", 75],
  landorus: ["unova-hall-of-fame", 70],
  thundurus: ["leader-drayden", 40],
  zekrom: ["unova-hall-of-fame", 50],
};

const MONKEY_OF = { snivy: "panpour", tepig: "pansage", oshawott: "pansear" };

describe("Unova, one-time Pokemon and gifts (plan 329)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(Object.entries(MONKEY_OF))(
    "%s: every legendary fight and every gift opens on the way",
    async (starter, monkey) => {
      const { legends, gifts } = await playForRewards(UNOVA_REGION, starter);

      expect(legends).toEqual(LEGENDS_AFTER);
      expect(Object.keys(legends).sort()).toEqual(
        UNOVA_REGION.story.legends
          .filter(({ needs }) => needs?.pokedex === undefined)
          .map(({ species }) => species)
          .sort(),
      );
      expect(gifts).toEqual({
        [monkey]: ["unova-accumula-speech", 10],
        archen: ["leader-burgh", 25],
      });
    },
  );
});
