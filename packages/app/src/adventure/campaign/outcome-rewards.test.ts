import { describe, expect, it } from "vitest";
import type { AdventureBattleOutcome } from "./adventure-combat";
import { createOwnedPokemon, newAdventureSave } from "./adventure-save";
import { buildOutcomeRewards } from "./outcome-rewards";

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
});
