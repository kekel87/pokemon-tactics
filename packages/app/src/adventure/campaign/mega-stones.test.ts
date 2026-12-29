import { createPrng } from "@pokemon-tactic/core";
import { MEGA_RING, MEGA_STONES } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ALL_REGIONS } from "../story/regions";
import { createOwnedPokemon, newAdventureSave } from "./adventure-save";
import { carriedMegaStones, giveMegaStone, megaStonesForSale, otherMegaStone } from "./mega-stones";

function teamOf(species: readonly string[], keyItems: readonly string[]) {
  const save = newAdventureSave("Red");
  save.team = species.map((id) => createOwnedPokemon(save, id, 50, createPrng(1)));
  save.keyItems = [...keyItems];
  return save;
}

const carriedBy = (save: ReturnType<typeof teamOf>) =>
  save.team.map(({ uid }) => carriedMegaStones(save).get(uid));

describe("who carries the Mega Stones of the bag", () => {
  it("nobody without the Mega Ring", () => {
    expect(carriedBy(teamOf(["lucario"], ["lucarionite"]))).toEqual([undefined]);
  });

  it("the first of its species, and nobody else", () => {
    const save = teamOf(["riolu", "lucario", "lucario"], [MEGA_RING, "lucarionite", "gengarite"]);

    expect(carriedBy(save)).toEqual([undefined, "lucarionite", undefined]);
  });

  it("the first one standing, a fainted one only for want of another", () => {
    const save = teamOf(["lucario", "lucario"], [MEGA_RING, "lucarionite"]);
    const [first, second] = save.team;
    if (first === undefined || second === undefined) {
      throw new Error("no Lucario");
    }
    first.currentHp = 0;
    expect(carriedBy(save)).toEqual([undefined, "lucarionite"]);
    second.currentHp = 0;
    expect(carriedBy(save)).toEqual(["lucarionite", undefined]);
  });

  it("Charizard switches between its two stones, and a second one takes what is left", () => {
    const save = teamOf(["charizard"], [MEGA_RING, "charizardite-x", "charizardite-y"]);
    const [first] = save.team;
    if (first === undefined) {
      throw new Error("no Charizard");
    }
    expect(carriedBy(save)).toEqual(["charizardite-x"]);
    expect(otherMegaStone(save, first)).toBe("charizardite-y");

    giveMegaStone(save, first.uid, "charizardite-y");
    expect(carriedBy(save)).toEqual(["charizardite-y"]);

    const second = createOwnedPokemon(save, "charizard", 50, createPrng(2));
    save.team.push(second);
    expect(carriedBy(save)).toEqual(["charizardite-y", "charizardite-x"]);
    giveMegaStone(save, second.uid, "charizardite-y");
    expect(carriedBy(save)).toEqual(["charizardite-x", "charizardite-y"]);
  });

  it("offers no switch to a species with a single stone", () => {
    const save = teamOf(["lucario"], [MEGA_RING, "lucarionite"]);

    expect(save.team.map((pokemon) => otherMegaStone(save, pokemon))).toEqual([undefined]);
  });
});

describe("the Mega Stones for sale", () => {
  it("none without the Mega Ring", () => {
    expect(megaStonesForSale(teamOf(["lucario"], []))).toEqual([]);
  });

  it("the strongest wait for more finished regions", () => {
    const save = teamOf(["lucario"], [MEGA_RING]);
    const sold = (regions: number) => {
      save.flags = ALL_REGIONS.slice(0, regions).map(({ story }) => story.championFlag);
      return megaStonesForSale(save);
    };

    expect(sold(4)).toContain("lucarionite");
    expect(sold(4)).not.toContain("dragoninite");
    expect(sold(5)).toContain("dragoninite");
    expect(sold(6)).not.toContain("mewtwonite-x");
    expect(sold(7)).toContain("mewtwonite-x");
  });

  it("every one the bag lacks, those of the player's Pokémon first", () => {
    const save = teamOf(["lucario"], [MEGA_RING, "gengarite"]);
    save.flags = ALL_REGIONS.map(({ story }) => story.championFlag);
    save.box = [createOwnedPokemon(save, "charizard", 50, createPrng(1))];
    const stones = megaStonesForSale(save);

    expect(stones.slice(0, 3).sort()).toEqual(["charizardite-x", "charizardite-y", "lucarionite"]);
    expect(stones).toHaveLength(MEGA_STONES.size - 1);
    expect(stones).not.toContain("gengarite");
  });
});
