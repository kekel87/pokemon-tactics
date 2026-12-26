import { WorldMapGraph } from "@pokemon-tactic/core";
import { KantoFlag, KantoKeyItem, loadData, loadKantoWorldMap } from "@pokemon-tactic/data";
import { beforeAll, describe, expect, it } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { applyAdventureOutcome } from "../campaign/adventure-combat";
import { type AdventureSave, newAdventureSave } from "../campaign/adventure-save";
import { buildTestSave, TEST_SAVE_NAMES } from "../campaign/test-saves";
import { roadblockAhead } from "./journey";
import { characterAt } from "./map-characters";
import { REGIONS } from "./regions";
import { lockBetween, lockedNodes, meets, villainCamp } from "./storyline";
import { travelEvent } from "./wild-sightings";

let graph: WorldMapGraph;

beforeAll(async () => {
  graph = new WorldMapGraph(await loadKantoWorldMap());
});

const camps = REGIONS.kanto.story.villains?.camps ?? [];
const lockedIn = (save: AdventureSave): string[] => [...lockedNodes(save, graph.map.edges)].sort();

function defeat(save: AdventureSave): void {
  const camp = villainCamp(save);
  const trainerIds = camp?.trainers.map(({ id }) => id) ?? [];
  const nodeId = camp?.nodeId ?? "";
  applyAdventureOutcome(save, adventureOutcome({ kind: "trainer", nodeId, trainerIds }, {}, save));
}

describe("Team Rocket's camps", () => {
  it("come one after the other, more and more numerous, on real places with real Pokémon", () => {
    const species = new Set(loadData().pokemon.map(({ id }) => id));
    const sizes = camps.map(({ trainers }) => trainers.length);

    expect(sizes).toEqual([...sizes].sort((first, second) => first - second));
    expect(new Set(camps.map(({ nodeId }) => nodeId)).size).toBe(camps.length);
    for (const { nodeId, holds, trainers } of camps) {
      const next = graph.neighbours(nodeId).map(({ to }) => to);
      expect(next).toEqual(expect.arrayContaining(holds === undefined ? [] : [holds]));
      expect(
        trainers.flatMap(({ team }) => team).filter((one) => !species.has(one.species)),
      ).toEqual([]);
    }
  });

  it("follow the story, from the first badge to Giovanni's", () => {
    const save = newAdventureSave("Red");
    const seen = [villainCamp(save)?.id];
    const advance = (step: () => void): void => {
      step();
      seen.push(villainCamp(save)?.id);
    };
    advance(() => save.badges.push("boulder-badge"));
    advance(() => save.keyItems.push(KantoKeyItem.SsTicket));
    advance(() => save.badges.push("thunder-badge"));
    advance(() => save.keyItems.push(KantoKeyItem.PokeFlute));
    advance(() => save.flags.push(KantoFlag.SilphFreed));
    advance(() => save.badges.push("volcano-badge"));
    advance(() => save.badges.push("earth-badge"));

    expect(seen).toEqual([undefined, ...camps.map(({ id }) => id), undefined]);
  });

  it("never close a place: all that was open stays so by another way", () => {
    const holding = TEST_SAVE_NAMES.map((name) => buildTestSave(name)).filter(
      (save) => villainCamp(save)?.holds !== undefined,
    );
    expect(holding.length).toBeGreaterThan(1);
    for (const save of holding) {
      const locked = lockedIn(save);
      defeat(save);
      expect(locked).toEqual(lockedIn(save));
    }
  });

  it("let Red walk by, and offer a battle where he stops", () => {
    const save = buildTestSave("team-rocket");

    expect(travelEvent(save, "route-24-2", "route-25-1", false)).toBeNull();
    expect(travelEvent(save, "route-24-2", null, false)?.kind).toBe("character");
  });

  it("bar one side of the road until they are beaten", () => {
    const save = buildTestSave("team-rocket-barrage");
    expect(lockBetween(save, "route-18-4", "route-18-5")).toBe("lock.villains");
    expect(lockBetween(save, "route-18-5", "route-18-4")).toBeNull();
    expect(roadblockAhead(save, graph, "route-18-2", "fuchsia-city")).toBe("route-18-4");
    expect(roadblockAhead(save, graph, "celadon-city", "fuchsia-city")).toBeNull();
    const { money } = save;
    defeat(save);

    expect(lockBetween(save, "route-18-4", "route-18-5")).toBeNull();
    expect(villainCamp(save)).toBeNull();
    expect(characterAt(save, "route-18-4")).toBeNull();
    expect(save.money).toBeGreaterThan(money);
  });

  it("settle elsewhere even when the last ones were left alone", () => {
    const save = buildTestSave("team-rocket");
    const before = villainCamp(save)?.id;
    save.keyItems.push(KantoKeyItem.SsTicket);

    expect(villainCamp(save)?.id).not.toBe(before);
    expect(meets(save, camps[1]?.needs)).toBe(true);
  });
});
