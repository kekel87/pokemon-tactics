import {
  findNeighbourInDirection,
  findWorldMapPath,
  isAdventureItemId,
  isSiteStep,
  type WorldMap,
  WorldMapEdgeKind,
  WorldMapGraph,
  WorldMapNodeKind,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import movesReference from "../../reference/moves.json";
import locationsEn from "../i18n/locations.en.json";
import locationsEs from "../i18n/locations.es.json";
import locationsFr from "../i18n/locations.fr.json";
import { loadData } from "../load-data";
import { adventureSpecies } from "./adventure-species";
import { JOHTO_ENCOUNTERS } from "./johto-encounters";
import { JOHTO_LEVEL_EVOLUTIONS } from "./johto-evolutions";
import { johtoMap } from "./johto-map";
import { JOHTO_STORY } from "./johto-story";
import { JOHTO_TRAINERS } from "./johto-trainers";
import { kantoMap } from "./kanto-map";
import { KANTO_STORY } from "./kanto-story";
import { KANTO_TRAINERS } from "./kanto-trainers";
import type { RegionStory, StoryCondition } from "./region-story";
import { TRAINER_CHARACTERS, trainerCharacterFor } from "./trainer-characters";

const map: WorldMap = johtoMap;
const story: RegionStory<string> = JOHTO_STORY;
const graph = new WorldMapGraph(map);
const nodeIds = new Set(map.nodes.map((node) => node.id));
const everywhere = new Set([WorldMapUnlock.Start, WorldMapUnlock.Surf]);
const moveIds = new Set((movesReference as unknown as { id: string }[]).map((move) => move.id));

/** Ce que la trame a déjà fait gagner. */
class Progress {
  private readonly badges = new Set<string>();
  private readonly flags = new Set<string>();

  reach(goal: RegionStory<string>["questSteps"][number]["goal"]): void {
    if (goal.kind === "badge") {
      this.badges.add(story.badgeOfLeader[goal.leaderId] ?? "");
    } else if (goal.kind === "flag") {
      this.flags.add(goal.flag);
    }
  }

  meets(needs: StoryCondition | undefined): boolean {
    return (
      (needs?.badge === undefined || this.badges.has(needs.badge)) &&
      (needs?.badgeCount === undefined || this.badges.size >= needs.badgeCount) &&
      (needs?.flag === undefined || this.flags.has(needs.flag)) &&
      needs?.keyItem === undefined
    );
  }

  /** Les étapes où l'on peut aller depuis le départ, verrous compris. */
  reachable(): Set<string> {
    const seen = new Set([map.start]);
    const queue = [map.start];
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      for (const edge of map.edges) {
        const next = edge.from === id ? edge.to : edge.to === id ? edge.from : undefined;
        const lock = story.edgeLocks.find(
          ({ between }) => between.includes(edge.from) && between.includes(edge.to),
        );
        const open = lock === undefined || (lock.sleeper === undefined && this.meets(lock.needs));
        if (next !== undefined && open && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen;
  }
}

describe("Johto world map", () => {
  it("keeps its towns, routes and places", () => {
    const count = (kind: WorldMapNodeKind) => map.nodes.filter((node) => node.kind === kind).length;

    expect(map.nodes).toHaveLength(107);
    expect(map.edges).toHaveLength(109);
    expect(count(WorldMapNodeKind.Town)).toBe(11);
    expect(new Set(map.nodes.filter(isSiteStep).map((node) => node.name)).size).toBe(7);
  });

  it("reaches every node from New Bark Town, and needs Surf for Cianwood City", () => {
    const reached = (node: string, unlocks: ReadonlySet<WorldMapUnlock>) =>
      findWorldMapPath(graph, map.start, node, unlocks) !== null;

    expect([...nodeIds].filter((id) => !reached(id, everywhere))).toEqual([]);
    expect(reached("cianwood-city", new Set([WorldMapUnlock.Start]))).toBe(false);
  });

  it("reaches every node with the cursor, jumping from neighbour to neighbour", () => {
    const directions = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const));
    const seen = new Set([map.start]);
    const queue = [map.start];
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      for (const [dx, dy] of directions.filter(([x, y]) => x !== 0 || y !== 0)) {
        const next = findNeighbourInDirection(graph, id, dx, dy);
        if (next && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }

    expect([...nodeIds].filter((id) => !seen.has(id))).toEqual([]);
  });

  it("draws every link with horizontal and vertical segments only", () => {
    const oblique = map.edges.filter((edge) =>
      edge.points.some((point, index) => {
        const next = edge.points[index + 1];
        return next !== undefined && point[0] !== next[0] && point[1] !== next[1];
      }),
    );

    expect(oblique.map((edge) => `${edge.from} → ${edge.to}`)).toEqual([]);
  });

  it("marks every sea link as needing Surf", () => {
    for (const edge of map.edges) {
      expect(edge.unlock === WorldMapUnlock.Surf).toBe(edge.kind === WorldMapEdgeKind.Surf);
    }
  });

  it("leaves at least one room between the two entrances of a place crossed", () => {
    const steps = map.nodes.filter(isSiteStep);
    const cramped = steps.filter(
      ({ name }) => steps.filter((other) => other.name === name).length < 3,
    );

    expect(cramped).toEqual([]);
  });

  it("names every town, place and place crossed in French, English and Spanish", () => {
    const languages: Record<string, string>[] = [locationsFr, locationsEn, locationsEs];
    const named = map.nodes.filter(
      (node) => node.kind !== WorldMapNodeKind.Step || isSiteStep(node),
    );

    expect(
      named.filter((node) => languages.some((names) => !names["name" in node ? node.name : ""])),
    ).toEqual([]);
  });

  it("shares only the League and Victory Road with Kanto", () => {
    const kanto = new Set<string>(kantoMap.nodes.map((node) => node.id));

    expect([...nodeIds].filter((id) => kanto.has(id)).sort()).toEqual([
      "indigo-plateau",
      "victory-road-2",
      "victory-road-north",
      "victory-road-south",
    ]);
  });
});

describe("Johto trainers", () => {
  it("stand on places that exist, in a site of the story", () => {
    const siteNodes = new Map(story.sites.map((site) => [site.id, site.nodeId]));

    expect(
      JOHTO_TRAINERS.filter(
        ({ nodeId, site }) =>
          !nodeIds.has(nodeId) || (site !== undefined && siteNodes.get(site) !== nodeId),
      ),
    ).toEqual([]);
  });

  it("have a unique id, across regions too", () => {
    const ids = [...KANTO_TRAINERS, ...JOHTO_TRAINERS].map((trainer) => trainer.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("have a character of their class", () => {
    const youngster = TRAINER_CHARACTERS.youngster.id;

    expect(
      JOHTO_TRAINERS.filter(
        ({ classId, id }) =>
          classId !== youngster && trainerCharacterFor(classId, id).id === youngster,
      ),
    ).toEqual([]);
  });

  it("give each starter its own rival, everywhere", () => {
    const rivals = JOHTO_TRAINERS.filter((trainer) => trainer.kind === "rival");

    for (const [starter, counters] of Object.entries(story.rivalStarters)) {
      const own = rivals.filter((trainer) => trainer.id.endsWith(`-vs-${starter}`));
      expect(own).toHaveLength(5);
      expect(
        own.filter(({ team }) => !team.some(({ species }) => counters.includes(species))),
      ).toEqual([]);
    }
  });

  it("run the eight Gyms", () => {
    const leaders = JOHTO_TRAINERS.filter((trainer) => trainer.kind === "gym-leader");

    expect(leaders.map((trainer) => trainer.id).sort()).toEqual(
      Object.keys(story.badgeOfLeader).sort(),
    );
  });

  it("know at least one move that exists", () => {
    for (const { id, team } of JOHTO_TRAINERS) {
      for (const { species, level } of team) {
        const known = adventureSpecies(species).learnset.filter((move) => move.level <= level);
        expect(known.length, `${id} : ${species}`).toBeGreaterThan(0);
        expect(known.filter((move) => !moveIds.has(move.moveId))).toEqual([]);
      }
    }
  });
});

describe("Johto wild Pokémon", () => {
  it("live on places that exist, with a known species and a level range", () => {
    for (const [nodeId, slots] of Object.entries(JOHTO_ENCOUNTERS)) {
      expect(nodeIds.has(nodeId), nodeId).toBe(true);
      for (const { species, minLevel, maxLevel, weight } of slots) {
        expect(adventureSpecies(species).learnset.length, species).toBeGreaterThan(0);
        expect(minLevel).toBeGreaterThan(0);
        expect(maxLevel).toBeGreaterThanOrEqual(minLevel);
        expect(weight).toBeGreaterThan(0);
      }
    }
  });

  it("live on every route step, but the beach before Surf", () => {
    const empty = map.nodes.filter(
      (node) => node.kind === WorldMapNodeKind.Step && !(node.id in JOHTO_ENCOUNTERS),
    );

    expect(empty.map((node) => node.id)).toEqual(["route-40-1"]);
  });

  it("evolve once per level, into species of Johto", () => {
    const sources = JOHTO_LEVEL_EVOLUTIONS.map((evolution) => evolution.from);

    expect(new Set(sources).size).toBe(sources.length);
    for (const { from, to } of JOHTO_LEVEL_EVOLUTIONS) {
      expect(adventureSpecies(from).id).toBe(from);
      expect(adventureSpecies(to).id).toBe(to);
    }
  });
});

describe("Johto species", () => {
  it("can all fight: a combat sheet, and a move the game plays", () => {
    const { pokemon, moves } = loadData();
    const fighters = new Set(pokemon.map((entry) => entry.id));
    const playable = new Set(moves.map((move) => move.id));
    const members = [
      ...JOHTO_TRAINERS.flatMap((trainer) => trainer.team),
      ...Object.values(JOHTO_ENCOUNTERS).flatMap((slots) =>
        slots.map(({ species, minLevel }) => ({ species, level: minLevel })),
      ),
      ...story.legends,
      ...story.gifts.flatMap(({ choices, level }) =>
        choices.map((species) => ({ species, level })),
      ),
    ];

    expect(members.filter(({ species }) => !fighters.has(species))).toEqual([]);
    expect(
      members.filter(
        ({ species, level }) =>
          !adventureSpecies(species).learnset.some(
            (move) => move.level <= level && playable.has(move.moveId),
          ),
      ),
    ).toEqual([]);
  });
});

describe("Johto story", () => {
  it("locks links and places that exist", () => {
    const links = new Set(map.edges.flatMap(({ from, to }) => [`${from}>${to}`, `${to}>${from}`]));
    const places = [
      ...story.sites,
      ...story.legends,
      ...story.gifts,
      ...story.rivalStages,
      ...story.questSteps,
      ...story.visits,
    ].map((entry) => entry.nodeId);

    const closed = [
      ...story.edgeLocks.map(({ between }) => between),
      ...(story.unfinished?.between ?? []),
    ];

    expect(closed.filter((between) => !links.has(between.join(">")))).toEqual([]);
    expect(
      [
        ...places,
        story.home,
        ...Object.keys(story.gymLocks),
        ...Object.keys(story.trainersWaitFor ?? {}),
        ...Object.keys(story.shops.inTown),
        ...story.placesWithoutSighting,
      ].filter((id) => !nodeIds.has(id)),
    ).toEqual([]);
  });

  it("shares no site, gift, flag or badge with Kanto", () => {
    const names = ({ sites, gifts, badgeOfLeader }: RegionStory<string>) => [
      ...sites.flatMap(({ id, reward }) => [id, reward.flag ?? "", reward.keyItem ?? ""]),
      ...gifts.map((gift) => `gift:${gift.id}`),
      ...Object.values(badgeOfLeader),
    ];
    const kanto = new Set(names(KANTO_STORY).filter((name) => name !== ""));

    expect(names(story).filter((name) => kanto.has(name))).toEqual([]);
  });

  it("gives items of the Adventure bag", () => {
    const items = story.sites.flatMap(({ reward }) => reward.item ?? []);

    expect(items.filter((item) => !isAdventureItemId(item))).toEqual([]);
  });

  it("opens each step of the quest with the steps before it", () => {
    const progress = new Progress();
    for (const { goal, nodeId } of story.questSteps) {
      const label = goal.kind === "badge" ? goal.leaderId : goal.kind === "flag" ? goal.flag : "";
      expect(progress.reachable().has(nodeId), `${label} : ${nodeId}`).toBe(true);
      if (goal.kind === "badge") {
        expect(progress.meets(story.gymLocks[nodeId]?.needs), label).toBe(true);
      } else if (goal.kind === "flag") {
        const site = story.sites.find(({ reward }) => reward.flag === goal.flag);
        const legend = story.legends.find(({ species }) => goal.flag === `legend:${species}`);
        const visit = story.visits.find(({ gives }) => gives.flag === goal.flag);
        expect(site ?? legend ?? visit, label).toBeDefined();
        expect(progress.meets(visit?.needs), label).toBe(true);
        expect(progress.meets(site?.lock?.needs), label).toBe(true);
        expect(progress.meets(legend?.needs), label).toBe(true);
      }
      progress.reach(goal);
    }

    expect([...nodeIds].filter((id) => !progress.reachable().has(id))).toEqual([]);
  });

  it("keeps the player in the first towns until the errand is done", () => {
    expect([...new Progress().reachable()].filter((id) => !id.startsWith("route-")).sort()).toEqual(
      ["cherrygrove-city", "new-bark-town"],
    );
  });
});
