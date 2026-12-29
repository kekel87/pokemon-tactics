import { MAX_LEVEL } from "@pokemon-tactic/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adventureOutcome } from "../../testing/adventure-outcome";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import { type AdventureEncounter, applyAdventureOutcome } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { startAdventure } from "../campaign/adventure-store";
import { buildTestSave } from "../campaign/test-saves";
import { ALL_REGIONS, findTrainer, REGIONS } from "./regions";
import { rematchTeam, rematchTrainers } from "./rematches";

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
