import { badgesOf, getLegalMoves, MACHINE_OF_BADGE } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ALL_REGIONS } from "../story/regions";
import { createOwnedPokemon, isPlayableMove, newAdventureSave } from "./adventure-save";
import {
  levelMovesOf,
  machineMovesOf,
  ownedMachines,
  specialMovesOf,
  teachMove,
} from "./team-moves";

describe("the moves a Pokémon can be taught from the team", () => {
  it("has a playable TM for every badge of every region", () => {
    const badges = ALL_REGIONS.flatMap(({ story }) => badgesOf(story));

    expect(Object.keys(MACHINE_OF_BADGE).sort()).toEqual([...badges].sort());
    expect(Object.values(MACHINE_OF_BADGE).filter((moveId) => !isPlayableMove(moveId))).toEqual([]);
  });

  it("gives back a move forgotten before evolving, and none above its level", () => {
    const moves = levelMovesOf({ species: "butterfree", level: 20 });

    expect(moves.map(({ moveId }) => moveId)).toContain("string-shot");
    expect(moves.every(({ level = 0 }) => level <= 20)).toBe(true);
    expect(new Set(moves.map(({ moveId }) => moveId)).size).toBe(moves.length);
  });

  it("has the TMs of the badges already won, once each, for those who can learn them", () => {
    const badges = ["boulder-badge", "stone-badge", "earth-badge"];

    expect(ownedMachines({ badges })).toEqual(["rock-tomb", "earthquake"]);
    expect(machineMovesOf({ badges }, { species: "charizard" })).toHaveLength(2);
    expect(getLegalMoves("pidgey").has("earthquake")).toBe(false);
    expect(machineMovesOf({ badges }, { species: "pidgey" })).toEqual([]);
  });

  it("sets the tutor moves apart, without those a TM or a level gives", () => {
    const special = (species: string, badges: string[] = []) =>
      specialMovesOf({ badges }, { species }).map(({ moveId }) => moveId);

    expect(special("beedrill")).toContain("twineedle");
    expect(special("beedrill")).not.toContain("quiver-dance");
    const byLevel = levelMovesOf({ species: "charizard", level: 100 }).map(({ moveId }) => moveId);
    expect(special("charizard").filter((moveId) => byLevel.includes(moveId))).toEqual([]);
  });

  it("replaces the chosen move, fills the first free place, and never teaches one twice", () => {
    const save = newAdventureSave("Red");
    const pokemon = createOwnedPokemon(save, "charmander", 5);
    save.box.push(pokemon);
    pokemon.moveIds = ["scratch", "growl"];

    teachMove(save, pokemon.uid, 3, "ember");
    expect(pokemon.moveIds).toEqual(["scratch", "growl", "ember"]);
    teachMove(save, pokemon.uid, 0, "smokescreen");
    expect(pokemon.moveIds).toEqual(["smokescreen", "growl", "ember"]);
    teachMove(save, pokemon.uid, 1, "ember");
    expect(pokemon.moveIds).toEqual(["smokescreen", "growl", "ember"]);
  });
});
