import {
  findWorldMapPath,
  isSiteStep,
  WorldMapGraph,
  WorldMapNodeKind,
} from "@pokemon-tactic/core";
import { AdventureRegionId, KantoFlag, legendFlag, loadKantoWorldMap } from "@pokemon-tactic/data";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { type AdventureEncounter, applyAdventureOutcome } from "../campaign/adventure-combat";
import { type AdventureSave, migrateSave } from "../campaign/adventure-save";
import { requireAdventure, startAdventure } from "../campaign/adventure-store";
import { travelToRegion } from "../campaign/region-travel";
import { buildTestSave } from "../campaign/test-saves";
import { arriveAt, TRAVEL_UNLOCKS } from "./journey";
import { announcedFlag, characterAt, roamingLegend } from "./map-characters";
import { lockedNodes, nextQuestNodes } from "./storyline";
import { moveWanderers, settleWanderers } from "./wanderers";
import { travelEvent, wildSightingAt } from "./wild-sightings";

/** Ce que la trame donne au légendaire dans `kanto-story.ts`. */
const SIGHT = 3;
const REST = 12;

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

const stepsTo = (from: string, to: string): number =>
  findWorldMapPath(graph, from, to, TRAVEL_UNLOCKS)?.length ?? Number.POSITIVE_INFINITY;

function stepTo(save: AdventureSave, node: string): void {
  save.position = node;
  moveWanderers(save, graph, { destination: null });
}

function legendNode(save: AdventureSave): string {
  const node = roamingLegend(save)?.node;
  if (node === undefined) {
    throw new Error("the legend is nowhere");
  }
  return node;
}

/** Red va droit vers lui pendant `count` étapes, ou jusqu'à le coincer. */
function runAfter(save: AdventureSave, count: number, visit: (before: string) => void): string[] {
  const places: string[] = [];
  while (places.length < count && legendNode(save) !== save.position) {
    const before = legendNode(save);
    const [next] = findWorldMapPath(graph, save.position, before, TRAVEL_UNLOCKS) ?? [];
    stepTo(save, next?.to ?? save.position);
    visit(before);
    places.push(legendNode(save));
  }
  return places;
}

function encounterWith(save: AdventureSave): AdventureEncounter {
  const legend = roamingLegend(save);
  return {
    kind: "wild",
    nodeId: legend?.node ?? "",
    foes: legend === null ? [] : [legend.foe],
    roaming: true,
  };
}

describe("the legendary Pokémon that roams the map", () => {
  it.each([
    ["bulbasaur", "entei"],
    ["charmander", "suicune"],
    ["squirtle", "raikou"],
  ])("is the one the game gives to %s: %s", (starter, species) => {
    const save = buildTestSave("apres-ligue", starter);
    stepTo(save, save.position);

    expect(roamingLegend(save)?.foe).toEqual({ species, level: 50 });
  });

  it("waits for the League", () => {
    const save = buildTestSave("apres-ligue");
    save.flags = save.flags.filter((flag) => flag !== KantoFlag.HallOfFame);
    stepTo(save, save.position);

    expect(roamingLegend(save)).toBeNull();
    expect(save.wanderers?.places).not.toHaveProperty("roaming-legend");
  });

  it("moves away from Red in sight, never past him, and only gives in with no way out", () => {
    for (let game = 0; game < 8; game++) {
      const save = buildTestSave("apres-ligue");
      save.createdAt = `game ${game}`;
      stepTo(save, save.position);
      runAfter(save, 60, (before) => {
        const place = legendNode(save);
        if (place !== before && stepsTo(save.position, before) <= SIGHT) {
          expect(stepsTo(save.position, place)).toBeGreaterThan(stepsTo(save.position, before));
        }
      });
    }
  });

  it("stands on open road only, away from the story, Blue and wild Pokémon", () => {
    const save = buildTestSave("apres-ligue");
    stepTo(save, save.position);
    runAfter(save, 80, () => {
      const node = graph.node(legendNode(save));
      expect(node.kind).toBe(WorldMapNodeKind.Step);
      expect(isSiteStep(node)).toBe(false);
      expect(node).not.toHaveProperty("water", true);
      expect(nextQuestNodes(save)).not.toContain(node.id);
      expect(wildSightingAt(save, node.id)).toBeNull();
      expect(lockedNodes(save, graph.map.edges).has(node.id)).toBe(false);
      expect(save.wanderers?.places.rival?.node).not.toBe(node.id);
    });
  });

  it("walks the same way in the same game", () => {
    const play = () => {
      const save = buildTestSave("legendaire-errant");
      return runAfter(save, 40, () => undefined);
    };
    const places = play();

    expect(new Set(places).size).toBeGreaterThan(5);
    expect(play()).toEqual(places);
  });

  it("finds its place in a game from before it, and leaves the rest of it alone", () => {
    const old = buildTestSave("apres-ligue");
    old.wanderers = { steps: 7, places: { rival: { node: "route-7-1", since: 7, level: 63 } } };
    startAdventure(migrateSave(JSON.parse(JSON.stringify(old))));
    const { wanderers: before, ...rest } = structuredClone(requireAdventure());
    settleWanderers(graph);
    const { wanderers, ...after } = requireAdventure();
    settleWanderers(graph);

    expect(wanderers?.places["roaming-legend"]?.node).toEqual(expect.any(String));
    expect(wanderers?.places.rival).toEqual(before?.places.rival);
    expect(after).toEqual(rest);
    expect(requireAdventure().wanderers).toEqual(wanderers);
  });

  it("stays in Kanto", () => {
    const save = buildTestSave("legendaire-errant");
    travelToRegion(save, AdventureRegionId.Johto);
    stepTo(save, save.position);

    expect(roamingLegend(save)).toBeNull();
    expect(save.wanderers).toBeUndefined();
  });

  it("is announced once", () => {
    const save = buildTestSave("legendaire-errant");
    expect(travelEvent(save, save.position, null, false)).toMatchObject({ kind: "roaming" });
    save.flags.push(announcedFlag(roamingLegend(save)?.foe.species ?? ""));

    expect(travelEvent(save, save.position, null, false)).toBeNull();
  });

  it("runs out of road past Cerulean City, and stops Red who reaches it", () => {
    startAdventure(buildTestSave("legendaire-coince"));
    let event = null;
    for (const node of ["cerulean-city", "route-24-1", "route-24-2", "route-25-1", "route-25-2"]) {
      event = arriveAt(graph, { node, next: null, destination: null, actionChosen: false });
      if (event?.kind === "character") {
        break;
      }
    }

    expect(event).toMatchObject({ kind: "character", character: { kind: "legend" } });
  });
});

describe("a battle with the roaming legendary Pokémon", () => {
  const cornered = (): AdventureSave => {
    const save = buildTestSave("legendaire-coince");
    save.position = legendNode(save);
    return save;
  };

  it("happens once when Red wins", () => {
    const save = cornered();
    const { foe } = roamingLegend(save) ?? {};
    applyAdventureOutcome(save, adventureOutcome(encounterWith(save), { won: true }, save));
    for (let step = 0; step < 2 * REST; step++) {
      stepTo(save, save.position);
    }

    expect(save.flags).toContain(legendFlag(foe?.species ?? ""));
    expect(roamingLegend(save)).toBeNull();
  });

  it.each([{ won: false }, { won: false, fled: true }])(
    "lets it come back later after %o",
    (result) => {
      const save = cornered();
      const { node, foe } = roamingLegend(save) ?? {};
      applyAdventureOutcome(save, adventureOutcome(encounterWith(save), result, save));

      expect(save.flags).not.toContain(legendFlag(foe?.species ?? ""));
      expect(characterAt(save, node ?? "")).toBeNull();
      for (let step = 1; step < REST; step++) {
        stepTo(save, save.position);
        expect(roamingLegend(save)).toBeNull();
      }
      stepTo(save, save.position);
      expect(roamingLegend(save)?.foe).toEqual(foe);
    },
  );
});
