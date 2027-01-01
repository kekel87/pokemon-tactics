import { KALOS_REGION, MEGA_RING } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";
import { type AdventureSave, registerCaught, registerSeen } from "../campaign/adventure-save";
import { requireAdventure } from "../campaign/adventure-store";
import { isMegaStone } from "../campaign/mega-stones";
import { ALL_REGIONS } from "./regions";
import { receiveGain } from "./story-gain";
import { visitsAt } from "./storyline";

/** L'étape de la trame après laquelle chaque Pokémon unique s'ouvre, avec son niveau. */
const LEGENDS_AFTER = {
  xerneas: ["kalos-headquarters-cleared", 50],
  zygarde: ["kalos-hall-of-fame", 70],
  mewtwo: ["kalos-hall-of-fame", 70],
  yveltal: ["kalos-hall-of-fame", 50],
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
        lapras: ["leader-korrina", 30],
        "floette-eternal": ["kalos-hall-of-fame", 50],
      });
    },
  );

  it("every Mega Stone of X and Y is given once, the last ones to whoever knows the right Pokémon", async () => {
    await playForRewards(KALOS_REGION, "froakie");
    const story = requireAdventure();
    const stonesIn = (save: AdventureSave) => save.keyItems.filter(isMegaStone);
    const places = new Set(KALOS_REGION.story.visits.map(({ nodeId }) => nodeId));

    // The hidden ones wait for the ring, which comes with the third League.
    expect(story.keyItems).not.toContain(MEGA_RING);
    expect(stonesIn(story)).toHaveLength(7);

    story.keyItems.push(MEGA_RING);
    story.flags.push(...ALL_REGIONS.map(({ story: { championFlag } }) => championFlag));
    registerSeen(story, ["gastly"]);
    registerCaught(story, ["charmeleon", "squirtle", "mewtwo"]);
    const open = () => [...places].flatMap((nodeId) => visitsAt(story, nodeId));
    for (let visits = open(); visits.length > 0; visits = open()) {
      for (const visit of visits) {
        receiveGain(story, visit.gives);
      }
    }
    const stones = stonesIn(story);
    expect(stones).toHaveLength(27);
    expect(new Set(stones).size).toBe(27);
  });
});
