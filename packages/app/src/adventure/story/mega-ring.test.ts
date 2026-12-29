import { WorldMapGraph } from "@pokemon-tactic/core";
import { AdventureRegionId, KalosFlag, MEGA_RING, MEGA_STONES } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { playForRewards } from "../../testing/play-for-rewards";
import { type AdventureEncounter, beginEncounter } from "../campaign/adventure-combat";
import { type AdventureSave, migrateSave, registerCaught } from "../campaign/adventure-save";
import { requireAdventure, startAdventure, updateAdventure } from "../campaign/adventure-store";
import { isMegaStone, MEGA_STONE_PRICE } from "../campaign/mega-stones";
import { travelToRegion } from "../campaign/region-travel";
import { buildTestSave } from "../campaign/test-saves";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { AdventureDirector } from "./adventure-director";
import { ALL_REGIONS, REGIONS, regionOf } from "./regions";
import { receiveGain } from "./story-gain";
import { visitLines } from "./story-lines";
import { story } from "./story-text";
import { lockedNodes, shiningStoneAt, siteLineup, visitsAt } from "./storyline";

const flush = async (): Promise<void> => {
  for (let index = 0; index < 20; index++) {
    await Promise.resolve();
  }
};

const GOT = story("megaRing.got");

/** Ouvre la carte ; `closedAt` : la page se ferme sur la réplique qui contient ce texte. */
function openMap(closedAt?: string) {
  const said: string[] = [];
  const say = async (line: DialogueLine): Promise<void> => {
    said.push(line.text);
    if (closedAt !== undefined && line.text.includes(closedAt)) {
      await new Promise(() => undefined);
    }
  };
  const director = new AdventureDirector({
    dialogue: {
      say,
      sayAll: async (lines) => {
        for (const line of lines) {
          await say(line);
        }
      },
      choose: async () => 1,
      chooseCard: async () => 0,
      ask: async (_line, fallback) => fallback,
      close: () => undefined,
    },
    evolve: async () => () => undefined,
    fight: () => undefined,
    alert: async () => undefined,
    openRegion: () => undefined,
  });
  return { director, said };
}

async function reopen(closedAt?: string): Promise<string[]> {
  const { director, said } = openMap(closedAt);
  director.start();
  await flush();
  return said;
}

/** Deux Ligues gagnées ailleurs qu'à Kanto et dans la région en cours : il n'en manque plus qu'une. */
function winTwoElsewhere(save: AdventureSave): void {
  const others = ALL_REGIONS.filter(
    ({ id }) =>
      id !== save.region && id !== AdventureRegionId.Kanto && id !== AdventureRegionId.Kalos,
  );
  save.flags.push(...others.slice(0, 2).map(({ story: { championFlag } }) => championFlag));
}

const rings = (save: AdventureSave): number =>
  save.keyItems.filter((item) => item === MEGA_RING).length;

/** Les visites de la région qui donnent une gemme. */
const stoneVisits = (region: AdventureRegionId) =>
  REGIONS[region].story.visits.filter(({ gives }) => gives.keyItems?.some(isMegaStone));

/** Leur Pokémon ne se rencontre dans aucune région, ou seulement à Kalos, dont la liste ne change pas. */
const NOWHERE =
  "audinite baxcalibrite chandelurite chesnaughtite crabominite darkranite delphoxite diancite dragalgite drampanite floettite froslassite galladite greninjite latiasite latiosite magearnite sharpedonite starminite zeraorite zygardite".split(
    " ",
  );

const OUTSIDE_KALOS = ALL_REGIONS.filter(({ id }) => id !== AdventureRegionId.Kalos);

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the Mega Ring of the third League (plan 347)", () => {
  it("comes on the map, right after the last fight of the League", async () => {
    startAdventure(buildTestSave("champion"));
    updateAdventure(winTwoElsewhere);
    const last = siteLineup(requireAdventure(), "elite-four").at(-1);
    const encounter: AdventureEncounter = {
      kind: "trainer",
      nodeId: "indigo-plateau",
      trainerIds: [last?.id ?? ""],
    };
    beginEncounter(encounter);
    expect(await reopen()).not.toContain(GOT);

    updateAdventure((save) => save.flags.push(regionOf(save).story.championFlag));
    const { director, said } = openMap();
    director.playReturn({ outcome: adventureOutcome(encounter, { won: true }), lines: [] });
    await flush();

    expect(said).toContain(GOT);
    expect(rings(requireAdventure())).toBe(1);
  });

  it.each(OUTSIDE_KALOS.map(({ id }) => id))("comes in %s as anywhere else", async (region) => {
    const save = buildTestSave("kanto-fini");
    save.flags = [];
    travelToRegion(save, region);
    const { intro, championFlag } = regionOf(save).story;
    save.flags = [intro.doneFlag];
    winTwoElsewhere(save);
    startAdventure(save);
    expect(await reopen()).toEqual([]);

    updateAdventure((draft) => draft.flags.push(championFlag));
    expect(await reopen()).toContain(GOT);
    expect(rings(requireAdventure())).toBe(1);
  });

  it("waits for the third League", async () => {
    startAdventure(buildTestSave("kanto-fini"));
    expect(await reopen()).toEqual([]);

    updateAdventure((save) => save.flags.push(REGIONS.johto.story.championFlag));
    expect(await reopen()).toEqual([]);

    updateAdventure((save) => save.flags.push(REGIONS.hoenn.story.championFlag));
    expect(await reopen()).toContain(GOT);
  });

  it("is brought once to a game that won its Leagues before, even played in another region since", async () => {
    const old = buildTestSave("kanto-fini");
    travelToRegion(old, AdventureRegionId.Johto);
    old.flags.push(REGIONS.johto.story.intro.doneFlag);
    winTwoElsewhere(old);
    startAdventure(migrateSave(JSON.parse(JSON.stringify(old))));

    expect(await reopen()).toContain(GOT);
    expect(await reopen()).toEqual([]);
    expect(rings(requireAdventure())).toBe(1);
  });

  it("waits for the end of the intro of a new region", async () => {
    const save = buildTestSave("kanto-fini");
    winTwoElsewhere(save);
    travelToRegion(save, AdventureRegionId.Johto);
    startAdventure(save);

    expect(await reopen()).not.toContain(GOT);
  });

  it("plays again when the page closes before the gift, never after", async () => {
    startAdventure(buildTestSave("kanto-fini"));
    updateAdventure(winTwoElsewhere);

    await reopen(story("megaRing.steven.gift"));
    expect(rings(requireAdventure())).toBe(0);

    await reopen(GOT);
    expect(rings(requireAdventure())).toBe(1);
    expect(await reopen()).toEqual([]);
  });

  it("does not come to a champion of Kalos with no other League", async () => {
    startAdventure(buildTestSave("kalos-maitre"));

    expect(await reopen()).not.toContain(GOT);
    expect(rings(requireAdventure())).toBe(0);
  });

  it("is promised, not given, at the Tower of Mastery", () => {
    const save = buildTestSave("kalos-mega");
    const scene = REGIONS.kalos.story.visits.find(
      ({ gives }) => gives.flag === KalosFlag.MegaScene,
    );
    const linesOf = () =>
      [...visitLines(save, scene?.before), ...visitLines(save, scene?.after)].map(
        ({ text }) => text,
      );
    startAdventure(save);
    expect(linesOf()).toContain(story("kalos.gurkinn.promise", { name: save.playerName }));
    receiveGain(save, scene?.gives ?? {});
    expect(rings(save)).toBe(0);

    save.keyItems.push(MEGA_RING);
    expect(linesOf()).toContain(story("kalos.gurkinn.owned", { name: save.playerName }));
    receiveGain(save, scene?.gives ?? {});
    expect(rings(save)).toBe(1);
    expect(save.flags).toContain(KalosFlag.MegaScene);
  });
});

describe("the Mega Stones out of Kalos (plan 345)", () => {
  it.each(OUTSIDE_KALOS.map((region) => [region.id, region] as const))(
    "%s: each one waits for the ring, then can be reached and taken once",
    async (id, region) => {
      await playForRewards(region, region.story.starters[0] ?? "");
      const save = requireAdventure();
      const visits = stoneVisits(id);
      registerCaught(
        save,
        visits.flatMap(({ needs }) => needs?.caught ?? []),
      );
      const open = () =>
        visits
          .filter((visit) => visitsAt(save, visit.nodeId).includes(visit))
          .map((visit) => visit.id);

      expect(visits.length).toBeGreaterThan(10);
      expect(open()).toEqual([]);

      save.keyItems.push(MEGA_RING);
      save.flags.push(...ALL_REGIONS.map(({ story: { championFlag } }) => championFlag));
      expect(open()).toEqual(visits.map((visit) => visit.id));
      const locked = lockedNodes(save, (await region.loadWorldMap()).edges);
      expect(visits.filter(({ nodeId }) => locked.has(nodeId))).toEqual([]);

      for (const { gives } of visits) {
        receiveGain(save, gives);
      }
      expect(open()).toEqual([]);
    },
  );

  it("shines before the ring, and a strong one after it, without being taken", () => {
    const save = buildTestSave("kanto-fini");
    const of = (stone: string) => {
      const visit = REGIONS.kanto.story.visits.find(({ gives }) => gives.keyItems?.includes(stone));
      registerCaught(save, visit?.needs?.caught ?? []);
      return visit?.nodeId ?? "";
    };
    const common = of("alakazite");
    const strong = of("mewtwonite-x");
    const takenAt = (nodeId: string) =>
      visitsAt(save, nodeId).flatMap(({ gives }) => gives.keyItems ?? []);

    expect(shiningStoneAt(save, common)).toBe("megaStone.asleep");
    expect(shiningStoneAt({ ...save, flags: [] }, common)).toBeNull();

    winTwoElsewhere(save);
    save.keyItems.push(MEGA_RING);
    expect(takenAt(common)).toContain("alakazite");
    expect(takenAt(strong)).not.toContain("mewtwonite-x");
    expect(shiningStoneAt(save, strong)).toBe("megaStone.tooStrong");

    save.flags.push(...ALL_REGIONS.map(({ story: { championFlag } }) => championFlag));
    expect(takenAt(strong)).toContain("mewtwonite-x");
    expect(shiningStoneAt(save, strong)).toBeNull();
  });

  it("a stone taken in a region waits nowhere else", () => {
    const save = buildTestSave("hoenn-fini");
    save.keyItems.push(MEGA_RING, "alakazite");

    expect(visitsAt(save, "route-116-1").map(({ id }) => id)).not.toContain("hoenn-alakazite");
  });

  it("covers the stones of every species met out of Kalos", () => {
    const placed = new Set(
      ALL_REGIONS.flatMap(({ id }) => stoneVisits(id).flatMap(({ gives }) => gives.keyItems ?? [])),
    );

    expect([...MEGA_STONES.keys()].filter((stone) => !placed.has(stone))).toEqual(NOWHERE);
  });
});

describe("Mega Stones in the shops", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function stonesSoldAt(townId: string): Promise<readonly string[]> {
    const graph = new WorldMapGraph(await regionOf(requireAdventure()).loadWorldMap());
    let sold: readonly string[] = [];
    openMap()
      .director.actionsAt(graph.node(townId), (_items, megaStones) => {
        sold = megaStones;
      })
      .find(({ label }) => label === story("menu.shop"))
      ?.run?.();
    return sold;
  }

  it("sells them where evolution stones are sold, for money, once each", async () => {
    startAdventure(buildTestSave("apres-ligue"));
    updateAdventure((save) => {
      save.keyItems.push(MEGA_RING);
      save.money = MEGA_STONE_PRICE;
    });

    expect(await stonesSoldAt("cerulean-city")).toEqual([]);
    expect(await stonesSoldAt("celadon-city")).toContain("lucarionite");

    const { director } = openMap();
    expect(director.buyMegaStone("lucarionite")).toBe(story("clerk.thanks"));
    expect(requireAdventure().money).toBe(0);
    expect(await stonesSoldAt("celadon-city")).not.toContain("lucarionite");
    expect(director.buyMegaStone("gengarite")).toBe(story("clerk.broke"));
    expect(requireAdventure().keyItems).not.toContain("gengarite");
  });
});
