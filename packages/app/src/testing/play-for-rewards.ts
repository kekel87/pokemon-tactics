import { type AdventureRegion, getPokemonName, type QuestGoal } from "@pokemon-tactic/data";
import { expect } from "vitest";
import { type AdventureEncounter, beginEncounter } from "../adventure/campaign/adventure-combat";
import {
  type AdventureSave,
  createOwnedPokemon,
  newAdventureSave,
} from "../adventure/campaign/adventure-save";
import {
  requireAdventure,
  startAdventure,
  updateAdventure,
} from "../adventure/campaign/adventure-store";
import { risenWild } from "../adventure/campaign/level-curve";
import { AdventureDirector } from "../adventure/story/adventure-director";
import { badgeOfLeader, regionOf } from "../adventure/story/regions";
import { legendChallenge } from "../adventure/story/rematches";
import { receiveGain, receiveSiteReward } from "../adventure/story/story-gain";
import { type StoryKey, story } from "../adventure/story/story-text";
import {
  facesPlayer,
  giftsAt,
  gymLock,
  legendAt,
  lockedNodes,
  pendingRival,
  siteCleared,
  siteLineup,
  siteLock,
  siteMeetsGoal,
  snorlaxAt,
  starterFlag,
  visitMeetsGoal,
  visitsAt,
} from "../adventure/story/storyline";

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

/** Équipe puis boîte : le dernier reçu est à la fin, l'équipe pleine ou non. */
const ownedOf = ({ team, box }: AdventureSave) => [...team, ...box];

function beat(save: AdventureSave, ids: readonly string[]): void {
  save.defeatedTrainers.push(...ids);
}

/** Gagne l'étape de la trame, si le jeu la propose vraiment au joueur à ce moment. */
function achieve(
  { trainers }: AdventureRegion<StoryKey>,
  save: AdventureSave,
  nodeId: string,
  goal: QuestGoal,
): void {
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

/** Réveille chaque Pokémon endormi en travers d'une route, dès que l'objet est en poche. */
function wakeSleepers(save: AdventureSave): void {
  for (const { sleeper } of regionOf(save).story.edgeLocks) {
    const flag = sleeper === undefined ? null : snorlaxAt(save, sleeper.node);
    if (flag !== null) {
      save.flags.push(flag);
    }
  }
}

function openPlaces(edges: Parameters<typeof lockedNodes>[1]): (nodeId: string) => boolean {
  const locked = lockedNodes(requireAdventure(), edges);
  return (nodeId) => !locked.has(nodeId);
}

/** Joue une région du départ à la fin et prend, par le menu des lieux, chaque Pokémon unique et chaque don dès qu'il s'ouvre. */
export async function playForRewards(region: AdventureRegion<StoryKey>, starter: string) {
  const { story: trame } = region;
  const { edges, nodes } = await region.loadWorldMap();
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
      // Une visite hors de la trame aussi : le cours d'histoire de Paldea ouvre les sanctuaires.
      for (const visit of trame.visits) {
        const save = requireAdventure();
        const inQuest = trame.questSteps.some(({ goal }) => visitMeetsGoal(visit, goal));
        const free = !inQuest && visitsAt(save, visit.nodeId).includes(visit);
        if (free && isOpen(visit.nodeId)) {
          updateAdventure((draft) => receiveGain(draft, visit.gives));
          found = true;
        }
      }
      // Un combat hors de la trame peut ouvrir la suite : Anabel lance la traque des Ultra-Chimères.
      for (const { nodeId, trainerPrefix } of trame.rivalStages) {
        const inQuest = trame.questSteps.some(
          ({ goal }) => goal.kind === "rival" && goal.trainerPrefix === trainerPrefix,
        );
        const rival =
          inQuest || !isOpen(nodeId) ? null : pendingRival(requireAdventure(), nodeId)?.trainer;
        if (rival?.id.startsWith(trainerPrefix)) {
          updateAdventure((draft) => beat(draft, [rival.id]));
          found = true;
        }
      }
      for (const { nodeId } of trame.legends) {
        const legend = legendAt(requireAdventure(), nodeId);
        if (legend === null || !isOpen(nodeId)) {
          continue;
        }
        const { level } = legendChallenge(requireAdventure(), legend);
        await runAction(
          nodeId,
          story("legend.action", { pokemon: getPokemonName(legend.species, "fr") }),
        );
        const fight = fights.at(-1);
        expect(fight).toMatchObject({
          kind: "wild",
          nodeId,
          foes: [risenWild(requireAdventure(), { species: legend.species, level })],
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
        const owned = ownedOf(requireAdventure()).length;
        await runAction(nodeId, story(gift.label));
        const received = ownedOf(requireAdventure()).at(-1);
        expect(ownedOf(requireAdventure())).toHaveLength(owned + 1);
        expect(giftsAt(requireAdventure(), nodeId)).not.toContain(gift);
        gifts[received?.species ?? ""] = [after, gift.level];
        found = true;
      }
    }
  };

  const save = newAdventureSave("Red", region.id);
  save.flags.push(trame.intro.doneFlag, starterFlag(starter));
  save.team.push(createOwnedPokemon(save, starter, 5));
  startAdventure(save);
  await takeWhatIsOpen("start");
  for (const { nodeId, goal } of trame.questSteps) {
    expect(openPlaces(edges)(nodeId), nameOf(goal)).toBe(true);
    if (goal.kind === "flag" && requireAdventure().flags.includes(goal.flag)) {
      // Un légendaire de la trame, rencontré dès qu'il s'est ouvert.
      continue;
    }
    updateAdventure((draft) => {
      achieve(region, draft, nodeId, goal);
      wakeSleepers(draft);
    });
    await takeWhatIsOpen(nameOf(goal));
  }
  return { legends, gifts };
}
