import {
  findNeighbourInDirection,
  findWorldMapPath,
  isAdventureItemId,
  isSiteStep,
  WorldMapEdgeKind,
  WorldMapGraph,
  WorldMapNodeKind,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import movesReference from "../../reference/moves.json";
import {
  type AdventureRegion,
  ALOLA_REGION,
  GALAR_REGION,
  HOENN_REGION,
  JOHTO_REGION,
  KALOS_REGION,
  KANTO_REGION,
  PALDEA_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
} from "../adventure/adventure-region";
import { adventureSpecies } from "../adventure/adventure-species";
import { facesStarter, openQuestSteps, type RegionStory } from "../adventure/region-story";
import { TRAINER_CHARACTERS, trainerCharacterFor } from "../adventure/trainer-characters";
import locationsEn from "../i18n/locations.en.json";
import locationsEs from "../i18n/locations.es.json";
import locationsFr from "../i18n/locations.fr.json";
import { loadData } from "../load-data";
import { RegionProgress } from "./region-progress";

const ALL_REGIONS: readonly AdventureRegion<string>[] = [
  KANTO_REGION,
  JOHTO_REGION,
  HOENN_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
  KALOS_REGION,
  ALOLA_REGION,
  GALAR_REGION,
  PALDEA_REGION,
];

/** Tous les ordres de ces routes ; un seul, vide, quand la région n'en a pas. */
const ordersOf = (routes: readonly string[]): string[][] =>
  routes.length === 0
    ? [[]]
    : routes.flatMap((first) =>
        ordersOf(routes.filter((route) => route !== first)).map((rest) => [first, ...rest]),
      );

/** Ce qu'une région a de propre ; les listes d'étapes sont triées. */
export interface RegionExpectations {
  readonly nodes: number;
  readonly links: number;
  readonly towns: number;
  /** Lieux qu'on traverse salle par salle. */
  readonly placesCrossed: number;
  /** Une étape qu'on n'atteint pas sans Surf. */
  readonly beyondTheSea: string;
  readonly sharedNodes: readonly string[];
  /** Combats du rival, pour chaque starter. */
  readonly rivalFights: number;
  readonly stepsWithoutWilds: readonly string[];
  /** Étapes encore fermées, trame finie. */
  readonly neverOpened: readonly string[];
  readonly openAtStart: readonly string[];
}

/** Les contrôles que toute région de l'Aventure passe : sa carte, ses dresseurs, ses sauvages, sa trame. */
export async function describeRegion(
  region: AdventureRegion<string>,
  expected: RegionExpectations,
): Promise<void> {
  const { trainers, encounters, story } = region;
  const others = ALL_REGIONS.filter(({ id }) => id !== region.id);
  const map = await region.loadWorldMap();
  const graph = new WorldMapGraph(map);
  const nodeIds = new Set(map.nodes.map((node) => node.id));
  const everywhere = new Set([WorldMapUnlock.Start, WorldMapUnlock.Surf]);
  const moveIds = new Set((movesReference as unknown as { id: string }[]).map((move) => move.id));

  describe("world map", () => {
    it("keeps its towns, routes and places", () => {
      const count = (kind: WorldMapNodeKind) =>
        map.nodes.filter((node) => node.kind === kind).length;

      expect(map.nodes).toHaveLength(expected.nodes);
      expect(map.edges).toHaveLength(expected.links);
      expect(count(WorldMapNodeKind.Town)).toBe(expected.towns);
      expect(new Set(map.nodes.filter(isSiteStep).map((node) => node.name)).size).toBe(
        expected.placesCrossed,
      );
    });

    it(`reaches every node from the start, and needs Surf for ${expected.beyondTheSea}`, () => {
      const reached = (node: string, unlocks: ReadonlySet<WorldMapUnlock>) =>
        findWorldMapPath(graph, map.start, node, unlocks) !== null;

      expect([...nodeIds].filter((id) => !reached(id, everywhere))).toEqual([]);
      expect(reached(expected.beyondTheSea, new Set([WorldMapUnlock.Start]))).toBe(false);
    });

    it("starts at the player's home", () => {
      expect(map.start).toBe(story.home);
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

    it("measures every link along its drawn path", () => {
      for (const edge of map.edges) {
        const drawn = edge.points.reduce((sum, point, index) => {
          const previous = edge.points[index - 1];
          return previous ? sum + Math.hypot(point[0] - previous[0], point[1] - previous[1]) : sum;
        }, 0);
        expect(edge.length, `${edge.from} → ${edge.to}`).toBeCloseTo(drawn, 0);
      }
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
      const named = map.nodes.flatMap((node) => {
        const isNamed = node.kind !== WorldMapNodeKind.Step || isSiteStep(node);
        return isNamed ? node.name : (node.area ?? []);
      });

      expect(named.filter((name) => languages.some((names) => !names[name]))).toEqual([]);
    });

    it("shares only the League and Victory Road with the other regions", async () => {
      const maps = await Promise.all(others.map((other) => other.loadWorldMap()));
      const elsewhere = new Set(maps.flatMap(({ nodes }) => nodes.map((node) => node.id)));

      expect([...nodeIds].filter((id) => elsewhere.has(id)).sort()).toEqual(expected.sharedNodes);
    });
  });

  describe("trainers", () => {
    it("stand on places that exist, in a site of the story", () => {
      const siteNodes = new Map(story.sites.map((site) => [site.id, site.nodeId]));

      expect(
        trainers.filter(
          ({ nodeId, site }) =>
            !nodeIds.has(nodeId) || (site !== undefined && siteNodes.get(site) !== nodeId),
        ),
      ).toEqual([]);
    });

    it("have a unique id, across regions too", () => {
      const ids = ALL_REGIONS.flatMap((each) => each.trainers.map((trainer) => trainer.id));

      expect(new Set(ids).size).toBe(ids.length);
    });

    it("have a character of their class", () => {
      const youngster = TRAINER_CHARACTERS.youngster.id;

      expect(
        trainers.filter(
          ({ classId, id, kind }) =>
            // Une épreuve n'a pas de dresseur.
            kind !== "trial" &&
            classId !== youngster &&
            trainerCharacterFor(classId, id).id === youngster,
        ),
      ).toEqual([]);
    });

    it("give each starter its own rival, everywhere", () => {
      const rivals = trainers.filter((trainer) => trainer.kind === "rival");

      const against = (starter: string) =>
        rivals.filter((trainer) => facesStarter(story, trainer, starter));

      for (const starter of story.starters) {
        expect(against(starter), starter).toHaveLength(expected.rivalFights);
      }
      expect(new Set(story.starters.flatMap(against)).size).toBe(rivals.length);
    });

    it("run every Gym, or every grand trial", () => {
      const leaders = trainers.filter((trainer) => trainer.kind === "gym-leader");

      expect(leaders.map((trainer) => trainer.id).sort()).toEqual(
        Object.keys(story.badgeOfLeader).sort(),
      );
    });

    it("know at least one move that exists", () => {
      for (const { id, team } of trainers) {
        for (const { species, level } of team) {
          const known = adventureSpecies(species).learnset.filter((move) => move.level <= level);
          expect(known.length, `${id} : ${species}`).toBeGreaterThan(0);
          expect(known.filter((move) => !moveIds.has(move.moveId))).toEqual([]);
        }
      }
    });
  });

  describe("wild Pokémon", () => {
    it("live on places that exist, with a known species and a level range", () => {
      for (const [nodeId, slots] of Object.entries(encounters)) {
        expect(nodeIds.has(nodeId), nodeId).toBe(true);
        for (const { species, minLevel, maxLevel, weight } of slots) {
          expect(adventureSpecies(species).learnset.length, species).toBeGreaterThan(0);
          expect(minLevel).toBeGreaterThan(0);
          expect(maxLevel).toBeGreaterThanOrEqual(minLevel);
          expect(weight).toBeGreaterThan(0);
        }
      }
    });

    it("live on every route step, but the ones known to be empty", () => {
      const empty = map.nodes.filter(
        (node) => node.kind === WorldMapNodeKind.Step && !(node.id in encounters),
      );

      expect(empty.map((node) => node.id)).toEqual(expected.stepsWithoutWilds);
    });
  });

  describe("species", () => {
    it("can all fight: a combat sheet, and a move the game plays", () => {
      const { pokemon, moves } = loadData();
      const fighters = new Set(pokemon.map((entry) => entry.id));
      const playable = new Set(moves.map((move) => move.id));
      const members = [
        ...trainers.flatMap((trainer) => trainer.team),
        ...Object.values(encounters).flatMap((slots) =>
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

  describe("story", () => {
    it("locks links and places that exist", () => {
      const links = new Set(
        map.edges.flatMap(({ from, to }) => [`${from}>${to}`, `${to}>${from}`]),
      );
      const places = [
        ...story.sites,
        ...story.legends,
        ...story.gifts,
        ...story.rivalStages,
        ...story.questSteps,
        ...story.visits,
      ].map((entry) => entry.nodeId);

      expect(story.edgeLocks.filter(({ between }) => !links.has(between.join(">")))).toEqual([]);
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

    it("shares no site, gift, flag or badge with the other regions", () => {
      const names = ({ sites, gifts, badgeOfLeader }: RegionStory<string>) => [
        ...sites.flatMap(({ id, reward }) => [id, reward.flag ?? "", reward.keyItem ?? ""]),
        ...gifts.map((gift) => `gift:${gift.id}`),
        ...Object.values(badgeOfLeader),
      ];
      const elsewhere = new Set(
        others.flatMap((other) => names(other.story)).filter((name) => name !== ""),
      );

      expect(names(story).filter((name) => elsewhere.has(name))).toEqual([]);
    });

    it("gives items of the Adventure bag", () => {
      const items = story.sites.flatMap(({ reward }) => reward.item ?? []);

      expect(items.filter((item) => !isAdventureItemId(item))).toEqual([]);
    });

    /** Joue la trame en prenant toujours, parmi les routes ouvertes ensemble, la première de `routes`. */
    const playQuest = (routes: readonly string[]): RegionProgress => {
      const progress = new RegionProgress(map, story);
      for (;;) {
        const open = openQuestSteps(story.questSteps, (goal) => progress.isDone(goal));
        const step =
          routes.flatMap((route) => open.filter((entry) => entry.route === route))[0] ?? open[0];
        if (step === undefined) {
          return progress;
        }
        const { goal, nodeId } = step;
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
          expect(progress.meets(site?.appears), label).toBe(true);
          expect(progress.meets(site?.lock?.needs), label).toBe(true);
          expect(progress.meets(legend?.needs), label).toBe(true);
        }
        progress.reach(goal);
        if (!progress.isDone(goal)) {
          throw new Error(`step never done: ${label} (${nodeId})`);
        }
      }
    };

    it("opens each step of the quest with the steps before it, whatever the order of the routes", () => {
      const routes = [...new Set(story.questSteps.flatMap(({ route }) => route ?? []))];

      for (const order of ordersOf(routes)) {
        const reached = playQuest(order).reachable();
        expect([...nodeIds].filter((id) => !reached.has(id)).sort()).toEqual(expected.neverOpened);
      }
    });

    it("keeps the player near home until the first errand is done", () => {
      expect([...new RegionProgress(map, story).reachable()].sort()).toEqual(expected.openAtStart);
    });
  });
}
