import { MAX_LEVEL } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { type AdventureEncounter, applyAdventureOutcome } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { startAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { ALL_REGIONS, findTrainer, REGIONS } from "./regions";
import { rematchTeam, rematchTrainers } from "./rematches";
import { facesPlayer, starterFlag } from "./storyline";

const idsAt = (save: AdventureSave, nodeId: string) =>
  rematchTrainers(save, nodeId).map(({ id }) => id);

function teamOf(save: AdventureSave, id: string) {
  const trainer = findTrainer(id);
  if (trainer === undefined) {
    throw new Error(id);
  }
  return rematchTeam(save, trainer);
}

const topOf = (save: AdventureSave, id: string) =>
  Math.max(...teamOf(save, id).map(({ level }) => level));

describe("rematches (plan 347)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("the leaders and the League wait for theirs once it is won, but not Giovanni, long gone", () => {
    const save = buildTestSave("kanto-fini");
    expect(idsAt(save, "pewter-city")).toContain("leader-brock");
    expect(idsAt(save, "viridian-city")).not.toContain("leader-giovanni");
    const league = idsAt(save, "indigo-plateau");
    expect(league.slice(0, 4)).toEqual([
      "elite-four-lorelei",
      "elite-four-bruno",
      "elite-four-agatha",
      "elite-four-lance",
    ]);
    expect(league).toHaveLength(5);

    save.flags = [];
    expect(idsAt(save, "pewter-city")).toEqual([]);
    expect(idsAt(save, "indigo-plateau")).toEqual([]);
  });

  it("a rival waits where they last lost, unless the League has them", () => {
    const waiting = (region: AdventureRegionId) => {
      const save = buildTestSave("kanto-fini");
      const { story, trainers } = REGIONS[region];
      save.region = region;
      save.flags = [story.championFlag, starterFlag(story.starters[0] ?? "")];
      save.defeatedTrainers = trainers
        .filter((trainer) => facesPlayer(save, trainer))
        .map(({ id }) => id);
      const nodes = new Set(trainers.map(({ nodeId }) => nodeId));
      return [...nodes].flatMap((nodeId) =>
        rematchTrainers(save, nodeId)
          .filter(({ kind }) => kind === "rival")
          .map(({ name }) => `${name} @${nodeId}`),
      );
    };

    expect(waiting(AdventureRegionId.Kanto)).toEqual([]);
    expect(waiting(AdventureRegionId.Johto)).toEqual(["Silver @victory-road-2"]);
    expect(waiting(AdventureRegionId.Sinnoh)).toEqual(["René @survival-area"]);
    expect(waiting(AdventureRegionId.Unova)).toEqual([
      "Tcheren @unova-route-10-1",
      "Bianca @nuvema-town",
    ]);
    expect(waiting(AdventureRegionId.Alola)).toContain("Guzma @hauoli-city");
    for (const region of ALL_REGIONS) {
      const names = waiting(region.id).map((entry) => entry.split(" @")[0]);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("a leader comes back above the League, with a grown team", () => {
    const save = buildTestSave("kanto-fini");

    expect(teamOf(save, "leader-brock")).toMatchObject([
      { species: "graveler", level: 66 },
      { species: "onix", level: 68 },
    ]);
    expect(topOf(save, "elite-four-lance")).toBe(68);
  });

  it("gets stronger with each League won, up to the highest level", () => {
    const save = buildTestSave("kanto-fini");
    const kalos = REGIONS.kalos;
    save.flags.push(kalos.story.championFlag);
    save.defeatedTrainers.push("kalos-elite-four-diantha");
    expect(topOf(save, "leader-brock")).toBe(73);

    for (const { trainers } of ALL_REGIONS) {
      for (const trainer of trainers) {
        expect(
          Math.max(...rematchTeam(save, trainer).map(({ level }) => level)),
          trainer.id,
        ).toBeLessThanOrEqual(MAX_LEVEL);
      }
    }
  });

  it("writes in the Pokédex the grown Pokémon it showed", () => {
    const save = buildTestSave("kanto-fini");
    startAdventure(save);
    save.seen = [];
    const encounter: AdventureEncounter = {
      kind: "trainer",
      nodeId: "pewter-city",
      trainerIds: ["leader-brock"],
      rematch: true,
    };
    applyAdventureOutcome(save, adventureOutcome(encounter, { won: true }));

    expect(save.seen).toEqual(expect.arrayContaining(["graveler", "onix"]));
  });

  it("losing one takes nothing back from the League", () => {
    const save = buildTestSave("kanto-fini");
    startAdventure(save);
    const beaten = [...save.defeatedTrainers];
    const encounter: AdventureEncounter = {
      kind: "trainer",
      nodeId: "indigo-plateau",
      trainerIds: ["elite-four-lorelei"],
      rematch: true,
    };
    applyAdventureOutcome(save, adventureOutcome(encounter, { won: false }));

    expect(save.defeatedTrainers).toEqual(beaten);
  });
});
