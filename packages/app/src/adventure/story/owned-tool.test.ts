import { AdventureRegionId, BICYCLE, GalarFlag, SinnohFlag } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { requireAdventure, startAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import type { DialogueLine } from "../dialogue/dialogue-box";
import { AdventureDirector } from "./adventure-director";
import { giveSiteReward } from "./after-battle";
import { regionOf } from "./regions";
import { story } from "./story-text";
import { Flag, KeyItem, siteById, siteCleared } from "./storyline";

const said: string[] = [];
const say = async (line: DialogueLine): Promise<void> => {
  said.push(line.text);
};
const sayAll = async (lines: readonly DialogueLine[]): Promise<void> => {
  said.push(...lines.map(({ text }) => text));
};

/** Une partie de cette région, cet outil en poche ou non, sans rien dans le sac. */
function openGame(region: AdventureRegionId, tool: string, owned: boolean): void {
  const save = buildTestSave("azuria");
  save.region = region;
  save.keyItems = owned ? [tool] : [];
  save.flags = [regionOf(save).story.intro.doneFlag];
  save.bag = {};
  startAdventure(save);
}

const count = (item: string): number =>
  requireAdventure().keyItems.filter((entry) => entry === item).length;

beforeEach(() => {
  said.length = 0;
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("a tool already received in another region (plan 345)", () => {
  it.each([
    {
      region: AdventureRegionId.Kanto,
      siteId: "pokemon-tower",
      tool: KeyItem.PokeFlute,
      flag: Flag.TowerFreed,
      first: [story("reward.pokeFlute")],
      again: story("reward.pokeFluteOwned"),
      instead: { "poke-ball": 1 },
    },
    {
      region: AdventureRegionId.Sinnoh,
      siteId: "galactic-eterna-building",
      tool: BICYCLE,
      flag: SinnohFlag.EternaBuildingFreed,
      first: [story("sinnoh.reward.eternaBuilding"), story("ride.howTo")],
      again: story("sinnoh.reward.eternaBuildingOwned"),
      instead: { "super-potion": 1 },
    },
  ])("$siteId: the tool the first time, something else after", async (scene) => {
    const { region, siteId, tool, flag, first, again, instead } = scene;
    const site = siteById(siteId);
    if (site === undefined) {
      throw new Error(`no site ${siteId}`);
    }
    for (const owned of [false, true]) {
      said.length = 0;
      openGame(region, tool, owned);
      await giveSiteReward({ say, sayAll }, site);

      expect(said).toEqual(owned ? [again] : first);
      expect(requireAdventure().bag).toEqual(owned ? instead : {});
      expect(count(tool)).toBe(1);
      expect(requireAdventure().flags).toContain(flag);
      expect(siteCleared(requireAdventure(), site)).toBe(true);
    }
  });

  it.each([false, true])("the cyclist of Galar, bicycle in the bag: %s", async (owned) => {
    openGame(AdventureRegionId.Galar, BICYCLE, owned);
    const { trainers, loadWorldMap } = regionOf(requireAdventure());
    const node = (await loadWorldMap()).nodes.find(({ id }) => id === "galar-route-5-3");
    requireAdventure().defeatedTrainers.push(
      ...trainers.filter(({ nodeId }) => nodeId === node?.id).map(({ id }) => id),
    );
    const director = new AdventureDirector({
      dialogue: {
        say,
        sayAll,
        choose: async () => 0,
        chooseCard: async () => 0,
        ask: async (_line, fallback) => fallback,
        close: () => undefined,
      },
      evolve: async () => () => undefined,
      fight: () => undefined,
      alert: async () => undefined,
      openRegion: () => undefined,
    });
    const visit = () =>
      node &&
      director
        .actionsAt(node, () => undefined)
        .find(({ label }) => label === story("galar.visit.bike"));
    visit()?.run?.();
    await vi.waitFor(() => expect(director.busy).toBe(false));

    expect(said).toEqual(
      owned
        ? [story("galar.bike.thanksOwned"), story("galar.bike.gotOwned")]
        : [story("galar.bike.thanks"), story("galar.bike.got"), story("ride.howTo")],
    );
    expect(requireAdventure().bag).toEqual(owned ? { "poke-ball": 1 } : {});
    expect(count(BICYCLE)).toBe(1);
    expect(requireAdventure().flags).toContain(GalarFlag.Bike);
    expect(visit()).toBeUndefined();
  });
});
