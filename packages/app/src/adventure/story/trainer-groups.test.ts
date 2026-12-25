import { type AdventureTrainer, JOHTO_TRAINERS, KANTO_TRAINERS } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import {
  type AdventureSave,
  createOwnedPokemon,
  newAdventureSave,
} from "../campaign/adventure-save";
import { gymLineup } from "./storyline";
import { battleNames, fightsAlone, trainerGroups } from "./trainer-groups";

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

    expect(sizes(trainerGroups(save, at("route-10-2")))).toEqual([[2, 2, 2]]);
    expect(sizes(trainerGroups(save, at("rock-tunnel-south")))).toEqual([[1, 2, 1]]);
    expect(sizes(trainerGroups(save, at("route-8-3")))).toEqual([[5], [2, 2]]);
  });

  it.each([1, 2])("groups nobody with %i Pokémon standing", (standing) => {
    const save = saveWithTeam(standing);
    const groups = NODES.flatMap((node) => trainerGroups(save, at(node)));

    expect(new Set(groups.map((group) => group.length))).toEqual(new Set([1]));
  });

  it.each([
    [3, 0, 4],
    [3, 3, 4],
    [4, 0, 5],
    [5, 0, 6],
    [6, 0, 6],
  ])("%i standing and %i fainted face up to %i Pokémon", (standing, fainted, limit) => {
    const save = saveWithTeam(standing, fainted);
    const foeCounts = NODES.flatMap((node) => trainerGroups(save, at(node)))
      .filter((group) => group.length > 1)
      .map((group) => group.flatMap((trainer) => trainer.team).length);

    expect(Math.max(...foeCounts)).toBe(limit);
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

  it("leaves each boss of Team Rocket alone in Johto", () => {
    const bosses = JOHTO_TRAINERS.filter(
      (trainer) => trainer.kind === "rocket" && fightsAlone(trainer),
    );

    expect(new Set(bosses.map((trainer) => trainer.classId))).toEqual(
      new Set(["proton", "petrel", "ariana", "archer"]),
    );
  });

  it("keeps the pupils before their leader", () => {
    const groups = trainerGroups(saveWithTeam(6), gymLineup(saveWithTeam(6), "saffron-city"));

    expect(sizes(groups)).toEqual([[1, 1, 3], [4]]);
    expect(groups.at(-1)?.[0]?.kind).toBe("gym-leader");
  });

  it.each([5, 6])("never lets a pupil join the leader's battle: %i standing", (standing) => {
    const [liam, brock] = gymLineup(saveWithTeam(6), "pewter-city");

    expect(
      trainerGroups(saveWithTeam(standing), gymLineup(saveWithTeam(6), "pewter-city")),
    ).toEqual([[liam], [brock]]);
    expect(brock?.kind).toBe("gym-leader");
  });

  it("lets nobody cross a trainer who fights alone", () => {
    const [before, after] = at("route-10-2");
    const leader = gymLineup(saveWithTeam(6), "pewter-city").at(-1);
    if (before === undefined || after === undefined || leader === undefined) {
      throw new Error("missing trainers");
    }

    expect(trainerGroups(saveWithTeam(6), [before, after])).toEqual([[before, after]]);
    expect(trainerGroups(saveWithTeam(6), [before, leader, after])).toEqual([
      [before],
      [leader],
      [after],
    ]);
  });
});

describe("battleNames", () => {
  it("numbers namesakes only", () => {
    const [grunt, other] = KANTO_TRAINERS.filter((trainer) => trainer.site === "rocket-hideout");
    const [liam] = gymLineup(saveWithTeam(6), "pewter-city");
    if (grunt === undefined || other === undefined || liam === undefined) {
      throw new Error("missing trainers");
    }

    expect(battleNames([grunt, liam, other])).toEqual([
      `${grunt.name} 1`,
      liam.name,
      `${other.name} 2`,
    ]);
    expect(battleNames([grunt])).toEqual([grunt.name]);
  });
});
