import {
  AdventureRegionId,
  getPokemonName,
  type QuestGoal,
  UNOVA_REGION,
} from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { type AdventureEncounter, beginEncounter } from "../campaign/adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  newAdventureSave,
} from "../campaign/adventure-save";
import { requireAdventure, startAdventure, updateAdventure } from "../campaign/adventure-store";
import { AdventureDirector } from "./adventure-director";
import { badgeOfLeader, regionOf } from "./regions";
import { receiveGain, receiveSiteReward } from "./story-gain";
import { story } from "./story-text";
import {
  facesPlayer,
  giftsAt,
  gymLock,
  legendAt,
  lockedNodes,
  siteCleared,
  siteLineup,
  siteLock,
  siteMeetsGoal,
  starterFlag,
  visitMeetsGoal,
  visitsAt,
} from "./storyline";

const { story: trame, trainers } = UNOVA_REGION;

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
};

const MONKEY_OF = { snivy: "panpour", tepig: "pansage", oshawott: "pansear" };

const flush = async (): Promise<void> => {
  for (let index = 0; index < 20; index++) {
    await Promise.resolve();
  }
};

const nameOf = (goal: QuestGoal): string => {
  switch (goal.kind) {
    case "badge":
      return goal.leaderId;
    case "key":
      return goal.item;
    case "flag":
      return goal.flag;
    case "rival":
      return goal.trainerPrefix;
  }
};

function beat(save: AdventureSave, ids: readonly string[]): void {
  save.defeatedTrainers.push(...ids);
}

/** Gagne l'étape de la trame, si le jeu la propose vraiment au joueur à ce moment. */
function achieve(save: AdventureSave, nodeId: string, goal: QuestGoal): void {
  if (goal.kind === "badge") {
    expect(gymLock(save, nodeId), nameOf(goal)).toBeNull();
    const leaders = trainers.filter((entry) => entry.nodeId === nodeId && facesPlayer(save, entry));
    const leader = leaders.find((entry) => entry.kind === "gym-leader");
    beat(save, [leader?.id ?? ""]);
    save.badges.push(badgeOfLeader(leader?.id ?? "") ?? "");
    return;
  }
  if (goal.kind === "rival") {
    const rival = trainers.find(
      (entry) => entry.id.startsWith(goal.trainerPrefix) && facesPlayer(save, entry),
    );
    beat(save, [rival?.id ?? ""]);
    return;
  }
  const { sites } = regionOf(save).story;
  const site = sites.find((entry) => entry.nodeId === nodeId && siteMeetsGoal(entry, goal));
  const visit = visitsAt(save, nodeId).find((entry) => visitMeetsGoal(entry, goal));
  if (site === undefined) {
    expect(visit, nameOf(goal)).toBeDefined();
    receiveGain(save, visit?.gives ?? {});
  } else {
    expect(siteLock(save, site), nameOf(goal)).toBeNull();
    beat(
      save,
      siteLineup(save, site.id).map(({ id }) => id),
    );
    receiveSiteReward(save, site);
  }
}

function openPlaces(edges: Parameters<typeof lockedNodes>[1]): (nodeId: string) => boolean {
  const locked = lockedNodes(requireAdventure(), edges);
  return (nodeId) => !locked.has(nodeId);
}

/** Joue Unys du départ à la fin et prend, par le menu des lieux, chaque Pokémon unique et chaque don dès qu'il s'ouvre. */
async function playUnova(starter: string) {
  const { edges, nodes } = await UNOVA_REGION.loadWorldMap();
  const fights: AdventureEncounter[] = [];
  const director = new AdventureDirector({
    dialogue: {
      say: async () => undefined,
      sayAll: async () => undefined,
      choose: async () => 0,
      chooseCard: async () => 0,
      ask: async (_line, fallback) => fallback,
      close: () => undefined,
    },
    evolve: async () => () => undefined,
    fight: (encounter) => {
      fights.push(encounter);
    },
    alert: async () => undefined,
    openRegion: () => undefined,
  });
  const runAction = async (nodeId: string, label: string): Promise<void> => {
    const place = nodes.find(({ id }) => id === nodeId);
    const action =
      place && director.actionsAt(place, () => undefined).find((item) => item.label === label);
    expect(action?.run, `${label} (${nodeId})`).toBeDefined();
    action?.run?.();
    await flush();
  };

  const legends: Record<string, [string, number]> = {};
  const gifts: Record<string, [string, number]> = {};
  const takeWhatIsOpen = async (after: string): Promise<void> => {
    for (let found = true; found; ) {
      found = false;
      const isOpen = openPlaces(edges);
      for (const site of trame.sites) {
        const save = requireAdventure();
        const inQuest = trame.questSteps.some(({ goal }) => siteMeetsGoal(site, goal));
        const free = !(inQuest || siteCleared(save, site)) && siteLock(save, site) === null;
        if (free && isOpen(site.nodeId)) {
          updateAdventure((draft) => receiveSiteReward(draft, site));
          found = true;
        }
      }
      for (const { nodeId } of trame.legends) {
        const legend = legendAt(requireAdventure(), nodeId);
        if (legend === null || !isOpen(nodeId)) {
          continue;
        }
        await runAction(
          nodeId,
          story("legend.action", { pokemon: getPokemonName(legend.species, "fr") }),
        );
        const fight = fights.at(-1);
        expect(fight).toMatchObject({
          kind: "wild",
          nodeId,
          foes: [{ species: legend.species, level: legend.level }],
        });
        if (fight !== undefined) {
          beginEncounter(fight);
        }
        expect(legendAt(requireAdventure(), nodeId)?.species).not.toBe(legend.species);
        legends[legend.species] = [after, legend.level];
        found = true;
      }
      for (const { nodeId } of trame.gifts) {
        const gift = giftsAt(requireAdventure(), nodeId)[0];
        if (gift === undefined || !isOpen(nodeId)) {
          continue;
        }
        const owned = requireAdventure().team.length;
        await runAction(nodeId, story(gift.label));
        const received = requireAdventure().team.at(-1);
        expect(requireAdventure().team).toHaveLength(owned + 1);
        expect(giftsAt(requireAdventure(), nodeId)).toEqual([]);
        gifts[received?.species ?? ""] = [after, received?.level ?? 0];
        found = true;
      }
    }
  };

  const save = newAdventureSave("Red", AdventureRegionId.Unova);
  save.flags.push(trame.intro.doneFlag, starterFlag(starter));
  save.team.push(createOwnedPokemon(save, starter, 5));
  startAdventure(save);
  await takeWhatIsOpen("start");
  for (const { nodeId, goal } of trame.questSteps) {
    expect(openPlaces(edges)(nodeId), nameOf(goal)).toBe(true);
    updateAdventure((draft) => achieve(draft, nodeId, goal));
    await takeWhatIsOpen(nameOf(goal));
  }
  return { legends, gifts };
}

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
      const { legends, gifts } = await playUnova(starter);

      expect(legends).toEqual(LEGENDS_AFTER);
      expect(Object.keys(legends).sort()).toEqual(
        trame.legends.map(({ species }) => species).sort(),
      );
      expect(gifts).toEqual({
        [monkey]: ["unova-accumula-speech", 10],
        archen: ["leader-burgh", 25],
      });
    },
  );
});
