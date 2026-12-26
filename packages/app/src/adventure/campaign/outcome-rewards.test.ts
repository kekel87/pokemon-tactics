import { AdventureRegionId } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLanguage } from "../../i18n";
import { createLocalStorageStub } from "../../testing/local-storage-stub";
import type { AdventureBattleOutcome } from "./adventure-combat";
import { createOwnedPokemon, newAdventureSave } from "./adventure-save";
import { useBalance } from "./balance";
import { buildOutcomeRewards } from "./outcome-rewards";
import { buildTestSave } from "./test-saves";

function wildWin(defeatedLevel: number): AdventureBattleOutcome {
  return {
    encounter: { kind: "wild", nodeId: "route-1-1", foes: [] },
    won: true,
    fled: false,
    quit: false,
    playerHp: {},
    defeated: [{ species: "pidgey", level: defeatedLevel }],
    captured: [],
    bag: {},
  };
}

describe("buildOutcomeRewards", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageStub().storage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the experience, the levels taken and the bar, without touching the save", () => {
    const save = newAdventureSave("Red");
    const starter = createOwnedPokemon(save, "charmander", 5, () => 0);
    save.team.push(starter);
    const before = structuredClone(save);

    const rewards = buildOutcomeRewards(save, wildWin(40), (moveId) => `move:${moveId}`);

    expect(save).toEqual(before);
    expect(rewards?.experience).toBeGreaterThan(0);
    const growth = rewards?.pokemon[0];
    expect(growth?.definitionId).toBe("charmander");
    expect(growth?.levelBefore).toBe(5);
    expect(growth?.levelAfter).toBeGreaterThan(5);
    expect(growth?.progressAfter).toBeGreaterThanOrEqual(0);
    expect(growth?.progressAfter).toBeLessThanOrEqual(1);
    expect(
      [...(growth?.learnedMoves ?? []), ...(growth?.wantsToLearn ?? [])].every((name) =>
        name.startsWith("move:"),
      ),
    ).toBe(true);
  });

  it("says how much more a late Pokemon received, and nothing about the others", () => {
    const save = buildTestSave("johto-apres-kanto");
    const newcomer = createOwnedPokemon(save, "cyndaquil", 5, () => 0.5);
    save.team = [...save.team.slice(0, 5), newcomer];
    const catchUps = () =>
      buildOutcomeRewards(save, wildWin(20), (moveId) => moveId)?.pokemon.map(
        ({ definitionId, catchUp }) => [definitionId, catchUp],
      );
    expect(catchUps()?.every(([, catchUp]) => catchUp === undefined)).toBe(true);

    useBalance("essai-cout-bas-pouce");
    const helped = catchUps()?.filter(([, catchUp]) => catchUp !== undefined);
    useBalance("actuel");

    expect(helped?.map(([species]) => species)).toContain("cyndaquil");
    expect(helped?.length).toBeLessThan(6);
  });

  it("leaves out a fainted Pokemon, which gains nothing", () => {
    const save = newAdventureSave("Red");
    const standing = createOwnedPokemon(save, "charmander", 5, () => 0);
    save.nextUid++;
    const fainted = createOwnedPokemon(save, "bulbasaur", 5, () => 0);
    fainted.currentHp = 0;
    save.team.push(standing, fainted);

    const rewards = buildOutcomeRewards(save, wildWin(5), (moveId) => moveId);

    expect(rewards?.pokemon.map((growth) => growth.definitionId)).toEqual(["charmander"]);
  });

  it("names a Totem Pokemon, which has no trainer, on the other side", () => {
    setLanguage("fr");
    const save = newAdventureSave("Red", AdventureRegionId.Alola);
    save.team.push(createOwnedPokemon(save, "litten", 13, () => 0));
    const against = (trainerId: string): AdventureBattleOutcome => ({
      ...wildWin(12),
      encounter: { kind: "trainer", nodeId: "verdant-cavern", trainerIds: [trainerId] },
    });

    const totem = buildOutcomeRewards(save, against("alola-totem-ilima"), (moveId) => moveId);
    const step = buildOutcomeRewards(save, against("alola-trial-ilima-1"), (moveId) => moveId);

    expect(totem?.wildSide).toBe("Rattatac d'Alola Dominant");
    expect(step?.wildSide).toBeUndefined();
  });

  it("still names it when the whole team is at level 100 and gains nothing", () => {
    setLanguage("fr");
    const save = newAdventureSave("Red", AdventureRegionId.Paldea);
    save.team.push(createOwnedPokemon(save, "sprigatito", 100, () => 0));

    const rewards = buildOutcomeRewards(
      save,
      {
        ...wildWin(16),
        encounter: {
          kind: "trainer",
          nodeId: "south-three-5",
          trainerIds: ["paldea-titan-cliff-2"],
        },
      },
      (moveId) => moveId,
    );

    expect(rewards?.experience).toBe(0);
    expect(rewards?.wildSide).toBe("Crabagarre Dominant");
  });

  it("names a Titan of Paldea from its first battle", () => {
    setLanguage("fr");
    const save = newAdventureSave("Red", AdventureRegionId.Paldea);
    save.team.push(createOwnedPokemon(save, "sprigatito", 20, () => 0));
    const sideAgainst = (trainerId: string): string | undefined =>
      buildOutcomeRewards(
        save,
        {
          ...wildWin(16),
          encounter: { kind: "trainer", nodeId: "south-three-5", trainerIds: [trainerId] },
        },
        (moveId) => moveId,
      )?.wildSide;

    expect(sideAgainst("paldea-titan-cliff-1")).toBe("Crabagarre Dominant");
    expect(sideAgainst("paldea-titan-cliff-2")).toBe("Crabagarre Dominant");
    expect(sideAgainst("paldea-titan-dragon-1")).toBe("Oyacata");
  });
});
