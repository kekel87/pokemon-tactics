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
import { RegionProgress } from "../testing/region-progress";
import { adventureSpecies } from "./adventure-species";
import { HOENN_ENCOUNTERS } from "./hoenn-encounters";
import { HOENN_LEVEL_EVOLUTIONS } from "./hoenn-evolutions";
import { hoennMap } from "./hoenn-map";
import { HOENN_STORY } from "./hoenn-story";
import { HOENN_TRAINERS } from "./hoenn-trainers";
import { johtoMap } from "./johto-map";
import { JOHTO_STORY } from "./johto-story";
import { JOHTO_TRAINERS } from "./johto-trainers";
import { kantoMap } from "./kanto-map";
import { KANTO_STORY } from "./kanto-story";
import { KANTO_TRAINERS } from "./kanto-trainers";
import type { RegionStory } from "./region-story";
import { TRAINER_CHARACTERS, trainerCharacterFor } from "./trainer-characters";

const map: WorldMap = hoennMap;
const story: RegionStory<string> = HOENN_STORY;
const graph = new WorldMapGraph(map);
const nodeIds = new Set(map.nodes.map((node) => node.id));
const everywhere = new Set([WorldMapUnlock.Start, WorldMapUnlock.Surf]);
const moveIds = new Set((movesReference as unknown as { id: string }[]).map((move) => move.id));

describe("Hoenn world map", () => {
  it("keeps its towns, routes and places", () => {
    const count = (kind: WorldMapNodeKind) => map.nodes.filter((node) => node.kind === kind).length;

    expect(map.nodes).toHaveLength(120);
    expect(map.edges).toHaveLength(127);
    expect(count(WorldMapNodeKind.Town)).toBe(16);
    expect(new Set(map.nodes.filter(isSiteStep).map((node) => node.name)).size).toBe(5);
  });

  it("reaches every node from Littleroot Town, and needs Surf for Sootopolis City", () => {
    const reached = (node: string, unlocks: ReadonlySet<WorldMapUnlock>) =>
      findWorldMapPath(graph, map.start, node, unlocks) !== null;

    expect([...nodeIds].filter((id) => !reached(id, everywhere))).toEqual([]);
    expect(reached("sootopolis-city", new Set([WorldMapUnlock.Start]))).toBe(false);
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

  it("shares only the names of Victory Road with Kanto and Johto", () => {
    const others = new Set<string>([...kantoMap.nodes, ...johtoMap.nodes].map((node) => node.id));

    expect([...nodeIds].filter((id) => others.has(id)).sort()).toEqual([
      "victory-road-2",
      "victory-road-north",
      "victory-road-south",
    ]);
  });
});

describe("Hoenn trainers", () => {
  it("stand on places that exist, in a site of the story", () => {
    const siteNodes = new Map(story.sites.map((site) => [site.id, site.nodeId]));

    expect(
      HOENN_TRAINERS.filter(
        ({ nodeId, site }) =>
          !nodeIds.has(nodeId) ||
          (site !== undefined && siteNodes.has(site) && siteNodes.get(site) !== nodeId),
      ),
    ).toEqual([]);
    // Leurs lieux viennent avec les tranches 2 à 5 du plan 326 ; personne ne les croise d'ici là.
    expect(
      [...new Set(HOENN_TRAINERS.flatMap(({ site }) => site ?? []))]
        .filter((site) => !siteNodes.has(site))
        .sort(),
    ).toEqual([
      "abandoned-ship",
      "aqua-hideout",
      "hoenn-elite-four",
      "jagged-pass",
      "magma-hideout",
      "mt-chimney",
      "mt-pyre",
      "mt-pyre-summit",
      "oceanic-museum",
      "seafloor-cavern",
      "seashore-house",
      "space-center",
      "trick-house",
      "weather-institute",
    ]);
  });

  it("have a unique id, across regions too", () => {
    const ids = [...KANTO_TRAINERS, ...JOHTO_TRAINERS, ...HOENN_TRAINERS].map(
      (trainer) => trainer.id,
    );

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("have a character of their class", () => {
    const youngster = TRAINER_CHARACTERS.youngster.id;

    expect(
      HOENN_TRAINERS.filter(
        ({ classId, id }) =>
          classId !== youngster && trainerCharacterFor(classId, id).id === youngster,
      ),
    ).toEqual([]);
  });

  it("give each starter its own rival, everywhere", () => {
    const rivals = HOENN_TRAINERS.filter((trainer) => trainer.kind === "rival");

    for (const [starter, counters] of Object.entries(story.rivalStarters)) {
      const own = rivals.filter((trainer) => trainer.id.endsWith(`-vs-${starter}`));
      expect(own).toHaveLength(5);
      expect(
        own.filter(({ team }) => !team.some(({ species }) => counters.includes(species))),
      ).toEqual([]);
    }
  });

  it("run the eight Gyms", () => {
    const leaders = HOENN_TRAINERS.filter((trainer) => trainer.kind === "gym-leader");

    expect(leaders.map((trainer) => trainer.id).sort()).toEqual(
      Object.keys(story.badgeOfLeader).sort(),
    );
  });

  it("know at least one move that exists", () => {
    for (const { id, team } of HOENN_TRAINERS) {
      for (const { species, level } of team) {
        const known = adventureSpecies(species).learnset.filter((move) => move.level <= level);
        expect(known.length, `${id} : ${species}`).toBeGreaterThan(0);
        expect(known.filter((move) => !moveIds.has(move.moveId))).toEqual([]);
      }
    }
  });
});

describe("Hoenn wild Pokémon", () => {
  it("live on places that exist, with a known species and a level range", () => {
    for (const [nodeId, slots] of Object.entries(HOENN_ENCOUNTERS)) {
      expect(nodeIds.has(nodeId), nodeId).toBe(true);
      for (const { species, minLevel, maxLevel, weight } of slots) {
        expect(adventureSpecies(species).learnset.length, species).toBeGreaterThan(0);
        expect(minLevel).toBeGreaterThan(0);
        expect(maxLevel).toBeGreaterThanOrEqual(minLevel);
        expect(weight).toBeGreaterThan(0);
      }
    }
  });

  it("live on every route step, but the towns of the sea", () => {
    const empty = map.nodes.filter(
      (node) => node.kind === WorldMapNodeKind.Step && !(node.id in HOENN_ENCOUNTERS),
    );

    expect(empty.map((node) => node.id)).toEqual([]);
  });

  it("evolve once per level, into species of Hoenn", () => {
    const sources = HOENN_LEVEL_EVOLUTIONS.map((evolution) => evolution.from);

    expect(new Set(sources).size).toBe(sources.length);
    for (const { from, to } of HOENN_LEVEL_EVOLUTIONS) {
      expect(adventureSpecies(from).id).toBe(from);
      expect(adventureSpecies(to).id).toBe(to);
    }
  });
});

describe("Hoenn species", () => {
  it("can all fight: a combat sheet, and a move the game plays", () => {
    const { pokemon, moves } = loadData();
    const fighters = new Set(pokemon.map((entry) => entry.id));
    const playable = new Set(moves.map((move) => move.id));
    const members = [
      ...HOENN_TRAINERS.flatMap((trainer) => trainer.team),
      ...Object.values(HOENN_ENCOUNTERS).flatMap((slots) =>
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

describe("Hoenn story", () => {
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
        ...Object.keys(story.wildsWaitFor ?? {}),
        ...Object.keys(story.shops.inTown),
        ...story.placesWithoutSighting,
      ].filter((id) => !nodeIds.has(id)),
    ).toEqual([]);
  });

  it("shares no site, gift, flag or badge with Kanto and Johto", () => {
    const names = ({ sites, gifts, badgeOfLeader }: RegionStory<string>) => [
      ...sites.flatMap(({ id, reward }) => [id, reward.flag ?? "", reward.keyItem ?? ""]),
      ...gifts.map((gift) => `gift:${gift.id}`),
      ...Object.values(badgeOfLeader),
    ];
    const others = new Set(
      [...names(KANTO_STORY), ...names(JOHTO_STORY)].filter((name) => name !== ""),
    );

    expect(names(story).filter((name) => others.has(name))).toEqual([]);
  });

  it("gives items of the Adventure bag", () => {
    const items = story.sites.flatMap(({ reward }) => reward.item ?? []);

    expect(items.filter((item) => !isAdventureItemId(item))).toEqual([]);
  });

  it("opens each step of the quest with the steps before it", () => {
    const progress = new RegionProgress(map, story);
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

    // La suite de Hoenn reste fermée (`unfinished`) : Poivressel attend la tranche 2.
    expect(progress.reachable().has("dewford-town")).toBe(true);
    expect(progress.reachable().has("slateport-city")).toBe(false);
  });

  it("keeps the player in the first towns until the errand is done", () => {
    expect(
      [...new RegionProgress(map, story).reachable()]
        .filter((id) => !id.startsWith("route-"))
        .sort(),
    ).toEqual(["littleroot-town", "oldale-town"]);
  });
});
