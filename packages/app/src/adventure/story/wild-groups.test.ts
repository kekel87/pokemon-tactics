import { createPrng } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { deployedTeam, isHorde } from "../campaign/deployment";
import { foeLevel } from "../campaign/level-curve";
import { buildTestSave } from "../campaign/test-saves";
import { wildTableAt } from "./storyline";
import { rollWildFoes } from "./wild-groups";

const ROUTE = "route-29-1";

/** Une équipe complète qui commence Johto après Kanto : les sauvages y ont l'âge d'évoluer. */
function saveInJohto() {
  const save = buildTestSave("kanto-fini");
  save.region = AdventureRegionId.Johto;
  return save;
}

const save = saveInJohto();
const random = createPrng(7);
const groups = Array.from({ length: 2000 }, () => rollWildFoes(save, ROUTE, random));
const table = wildTableAt(save, ROUTE) ?? [];
const firstStages = new Set(table.map(({ species }) => species));

describe("rollWildFoes", () => {
  it("sends a horde of four to six now and then", () => {
    const hordes = groups.filter(isHorde);
    expect(hordes.length / groups.length).toBeGreaterThan(0.1);
    expect(hordes.length / groups.length).toBeLessThan(0.2);
    expect(new Set(hordes.map(({ length }) => length))).toEqual(new Set([4, 5, 6]));
  });

  it("keeps evolved ones rare, one per family at most, and old enough", () => {
    const evolved = groups.flatMap((foes) =>
      foes.filter(({ species }) => !firstStages.has(species)).map((foe) => ({ foe, foes })),
    );
    const total = groups.flat().length;
    expect(evolved.length).toBeGreaterThan(0);
    expect(evolved.length / total).toBeLessThan(0.15);
    for (const { foe, foes } of evolved) {
      expect(foes.filter(({ species }) => species === foe.species)).toHaveLength(1);
    }
  });

  it("makes the young of a horde weaker than the wild ones of the place", () => {
    const weakest = Math.min(...table.map(({ minLevel }) => foeLevel(save, minLevel)));
    const young = groups
      .filter(isHorde)
      .flat()
      .filter(({ species }) => firstStages.has(species));
    expect(Math.max(...young.map(({ level }) => level))).toBeLessThan(weakest);
  });

  it("spares a team that could not answer", () => {
    const small = saveInJohto();
    small.team = small.team.slice(0, 3);
    const met = Array.from({ length: 500 }, () => rollWildFoes(small, ROUTE, random));
    expect(met.some(isHorde)).toBe(false);
  });
});

describe("deployedTeam", () => {
  it("sends the whole team against a horde, five at most otherwise", () => {
    expect(save.team).toHaveLength(6);
    expect(deployedTeam(save, 4, true)).toHaveLength(6);
    expect(deployedTeam(save, 3, true)).toHaveLength(5);
    expect(deployedTeam(save, 6, false)).toHaveLength(5);
  });
});
