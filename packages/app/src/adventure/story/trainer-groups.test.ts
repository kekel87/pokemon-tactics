import { type AdventureTrainer, KANTO_TRAINERS } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  type AdventureSave,
  createOwnedPokemon,
  newAdventureSave,
} from "../campaign/adventure-save";
import { gymLineup } from "./storyline";
import { fightsAlone, trainerGroups } from "./trainer-groups";

function saveWithTeam(standing: number, fainted = 0): AdventureSave {
  const save = newAdventureSave("Red");
  for (let index = 0; index < standing + fainted; index++) {
    const pokemon = createOwnedPokemon(save, "charmander", 20, () => 0);
    if (index >= standing) {
      pokemon.currentHp = 0;
    }
    save.team.push(pokemon);
  }
  return save;
}

const NODES = [...new Set(KANTO_TRAINERS.map((trainer) => trainer.nodeId))];
const at = (nodeId: string): AdventureTrainer[] =>
  KANTO_TRAINERS.filter((trainer) => trainer.nodeId === nodeId && trainer.site === undefined);
const sizes = (groups: readonly (readonly AdventureTrainer[])[]): number[][] =>
  groups.map((group) => group.map((trainer) => trainer.team.length));

describe("trainerGroups", () => {
  it("counts Pokémon, not trainers, and lets a later trainer fill a group", () => {
    const save = saveWithTeam(6);

    expect(sizes(trainerGroups(save, at("route-10-2")))).toEqual([[2, 2], [2]]);
    expect(sizes(trainerGroups(save, at("rock-tunnel-south")))).toEqual([[1, 2, 1]]);
    expect(sizes(trainerGroups(save, at("route-8-3")))).toEqual([[5], [2, 2]]);
  });

  it.each([
    [1, 0],
    [3, 0],
    [5, 0],
    [6, 0],
    [3, 3],
  ])("keeps the player ahead of any group: %i standing, %i fainted", (standing, fainted) => {
    const save = saveWithTeam(standing, fainted);
    const groups = NODES.flatMap((node) => trainerGroups(save, at(node)));

    for (const group of groups.filter((entry) => entry.length > 1)) {
      const foes = group.flatMap((trainer) => trainer.team).length;
      expect(foes).toBeLessThan(Math.min(5, standing));
    }
  });

  it("loses nobody and never repeats a trainer", () => {
    for (const node of NODES) {
      const grouped = trainerGroups(saveWithTeam(6), at(node)).flat();
      expect(grouped).toHaveLength(at(node).length);
      expect(new Set(grouped)).toEqual(new Set(at(node)));
    }
  });

  it("leaves leaders, rival, Elite Four, Champion and Giovanni alone", () => {
    const solo = KANTO_TRAINERS.filter(fightsAlone);
    const rockets = solo.filter((trainer) => trainer.kind === "rocket");

    expect(new Set(solo.map((trainer) => trainer.kind))).toEqual(
      new Set(["rival", "gym-leader", "elite-four", "champion", "rocket"]),
    );
    expect(rockets.map((trainer) => trainer.name)).toEqual(["Giovanni", "Giovanni"]);
  });

  it("keeps the pupils before their leader", () => {
    const groups = trainerGroups(saveWithTeam(6), gymLineup("saffron-city"));

    expect(sizes(groups)).toEqual([[1, 1], [3], [4]]);
    expect(groups.at(-1)?.[0]?.kind).toBe("gym-leader");
  });
});
