import { isSiteStep, WorldMapGraph, WorldMapNodeKind } from "@pokemon-tactic/core";
import { AdventureRegionId, loadKantoWorldMap } from "@pokemon-tactic/data";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import {
  type AdventureEncounter,
  applyAdventureOutcome,
  encounterTrainers,
} from "../campaign/adventure-combat";
import {
  type AdventureSave,
  loadAdventureSave,
  migrateSave,
  newAdventureSave,
} from "../campaign/adventure-save";
import { requireAdventure, startAdventure } from "../campaign/adventure-store";
import { travelToRegion } from "../campaign/region-travel";
import { buildTestSave } from "../campaign/test-saves";
import { arriveAt } from "./journey";
import { challengerAt, lastRivalBattle, mapCharacters, topLevel } from "./map-characters";
import { lockedNodes, nextQuestNodes, pendingTrainers } from "./storyline";
import { moveWanderers, settleWanderers } from "./wanderers";
import { travelEvent, wildSightingAt } from "./wild-sightings";

let graph: WorldMapGraph;

beforeAll(async () => {
  graph = new WorldMapGraph(await loadKantoWorldMap());
});

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageStub().storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Red marche `count` étapes au hasard des routes ouvertes, toujours les mêmes ; rend les places du rival. */
function wander(save: AdventureSave, count: number, visit: () => void = () => undefined) {
  const places: (string | null)[] = [];
  let before = "";
  for (let index = 0; index < count; index++) {
    const locked = lockedNodes(save, graph.map.edges);
    const open = graph.neighbours(save.position).filter(({ to }) => !locked.has(to));
    const onward = open.filter(({ to }) => to !== before);
    const next = (onward.length > 0 ? onward : open)[index % Math.max(1, onward.length)];
    before = save.position;
    save.position = next?.to ?? save.position;
    moveWanderers(save, graph, { destination: null });
    places.push(save.wanderers?.places.rival?.node ?? null);
    visit();
  }
  return places;
}

const findRival = (save: AdventureSave) => mapCharacters(save).find(({ id }) => id === "rival");

function rivalNow(save: AdventureSave) {
  const rival = findRival(save);
  if (rival?.kind !== "trainers") {
    throw new Error("the rival is nowhere");
  }
  return rival;
}

function encounterWith(save: AdventureSave): AdventureEncounter {
  const { node, level, trainers } = rivalNow(save);
  return {
    kind: "trainer",
    nodeId: node,
    trainerIds: trainers.map(({ id }) => id),
    wanderingLevel: level ?? 0,
  };
}

describe("the rival who wanders on the map", () => {
  it("walks the same way in the same game, and another way in another", () => {
    const places = wander(buildTestSave("celadopole"), 60);
    const other = buildTestSave("celadopole");
    other.createdAt = "another game";

    expect(new Set(places).size).toBeGreaterThan(5);
    expect(wander(buildTestSave("celadopole"), 60)).toEqual(places);
    expect(wander(other, 60)).not.toEqual(places);
  });

  it("never stands in the way of the story, of a wild Pokémon or of Red", () => {
    for (const name of ["azuria", "carmin", "celadopole", "sylphe", "apres-ligue"] as const) {
      const save = buildTestSave(name);
      wander(save, 80, () => {
        const rival = findRival(save);
        if (rival === undefined || challengerAt(save, rival.node) === null) {
          return;
        }
        const node = graph.node(rival.node);
        expect(node.kind).toBe(WorldMapNodeKind.Step);
        expect(isSiteStep(node)).toBe(false);
        expect(pendingTrainers(save, rival.node)).toEqual([]);
        expect(wildSightingAt(save, rival.node)).toBeNull();
        expect(lockedNodes(save, graph.map.edges).has(rival.node)).toBe(false);
      });
    }
  });

  it("stays home until his first battle after the tutorial", () => {
    const save = newAdventureSave("Red");
    wander(save, 5);

    expect(lastRivalBattle(save)).toBeNull();
    expect(findRival(save)).toBeUndefined();
  });

  it("waits where the story wants him rather than elsewhere", () => {
    const save = buildTestSave("azuria");
    save.defeatedTrainers = save.defeatedTrainers.filter((id) => !id.includes("cerulean"));
    moveWanderers(save, graph, { destination: null });

    expect(rivalNow(save).node).toBe("cerulean-city");
    expect(challengerAt(save, "cerulean-city")).toBeNull();
  });

  it("lets Red walk by, and offers a battle only where he stops", () => {
    const save = buildTestSave("rival-balade");
    const { node } = rivalNow(save);

    expect(travelEvent(save, node, "saffron-city", false)).toBeNull();
    expect(travelEvent(save, node, null, true)).toBeNull();
    expect(travelEvent(save, node, null, false)?.kind).toBe("character");
  });

  it("does not move when the map opens again, nor through the save", () => {
    startAdventure(buildTestSave("celadopole"));
    settleWanderers(graph);
    const { wanderers } = requireAdventure();
    settleWanderers(graph);

    expect(requireAdventure().wanderers).toEqual(wanderers);
    expect(loadAdventureSave()?.wanderers).toEqual(wanderers);
  });

  it("finds his place in a game from before him, and leaves the rest of it alone", () => {
    startAdventure(migrateSave(JSON.parse(JSON.stringify(buildTestSave("celadopole")))));
    const old = structuredClone(requireAdventure());
    expect(old).not.toHaveProperty("wanderers");
    settleWanderers(graph);
    const { wanderers, ...rest } = requireAdventure();

    expect(wanderers?.places.rival?.node).toEqual(expect.any(String));
    expect(rest).toEqual(old);
  });

  it("refuses a save whose wanderers are malformed", () => {
    const save = { ...buildTestSave("celadopole"), wanderers: { steps: 1, places: { rival: {} } } };

    expect(() => migrateSave(JSON.parse(JSON.stringify(save)))).toThrow("wanderers");
  });

  it("waits for Red who comes to him", () => {
    startAdventure(buildTestSave("rival-balade"));
    for (const node of ["route-8-3", "route-8-2"]) {
      arriveAt(graph, { node, next: "route-8-1", destination: "route-8-1", actionChosen: false });
    }
    const event = arriveAt(graph, {
      node: "route-8-1",
      next: null,
      destination: "route-8-1",
      actionChosen: false,
    });

    expect(event?.kind).toBe("character");
  });

  it("keeps his place in Kanto while Red is away, and writes nothing elsewhere", () => {
    const save = buildTestSave("rival-balade");
    const { wanderers } = structuredClone(save);
    travelToRegion(save, AdventureRegionId.Johto);
    moveWanderers(save, graph, { destination: null });
    expect(save.wanderers).toBeUndefined();
    travelToRegion(save, AdventureRegionId.Kanto);

    expect(save.wanderers).toEqual(wanderers);
  });
});

describe("a battle with the wandering rival", () => {
  it("brings his last team, raised as a whole to the level of the place", () => {
    const save = buildTestSave("celadopole");
    wander(save, 1);
    const encounter = encounterWith(save);
    const [trainer] = encounterTrainers(encounter);
    const last = lastRivalBattle(save);

    expect(trainer?.team).toHaveLength(last?.team.length ?? 0);
    expect(trainer && topLevel(trainer)).toBe(rivalNow(save).level);
    expect(trainer?.site).toBeUndefined();
    expect(trainer?.id).not.toBe(last?.id);
  });

  it.each([true, false])("leaves the story as it was, won: %s", (won) => {
    const save = buildTestSave("rival-balade");
    const { defeatedTrainers, flags, badges, money } = structuredClone(save);
    const quests = nextQuestNodes(save);
    const reward = lastRivalBattle(save)?.reward ?? 0;
    applyAdventureOutcome(save, adventureOutcome(encounterWith(save), { won }, save));

    expect(save.defeatedTrainers).toEqual(defeatedTrainers);
    expect(save.flags).toEqual(flags);
    expect(save.badges).toEqual(badges);
    expect(nextQuestNodes(save)).toEqual(quests);
    expect(save.money).toBe(won ? money + reward : money);
    expect(findRival(save)).toBeUndefined();
  });

  it("sends him away for a while, then he comes back", () => {
    const save = buildTestSave("rival-balade");
    applyAdventureOutcome(save, adventureOutcome(encounterWith(save), {}, save));
    const places = wander(save, 20);

    expect(places.slice(0, 11).every((place) => place === null)).toBe(true);
    expect(places.at(-1)).not.toBeNull();
  });
});
