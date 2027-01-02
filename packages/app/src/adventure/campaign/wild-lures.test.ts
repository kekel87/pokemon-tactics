import { createPrng } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { rollWildFoes } from "../story/wild-groups";
import { ambushAt, recordCrossing } from "../story/wild-sightings";
import { isHorde } from "./deployment";
import { buildTestSave } from "./test-saves";
import { activeLures, canUseLure, spendHoney, toggleFlute, useLure } from "./wild-lures";

const ROUTE = "route-29-1";

/** Une équipe complète qui commence Johto après Kanto, sur une route qu'elle ne domine pas. */
function saveInJohto() {
  const save = buildTestSave("kanto-fini");
  save.region = AdventureRegionId.Johto;
  for (const pokemon of save.team) {
    pokemon.level = 30;
  }
  save.bag = { repel: 2, honey: 2 };
  return save;
}

function crossings(save: ReturnType<typeof saveInJohto>, count: number): number {
  let ambushes = 0;
  for (let step = 0; step < count; step++) {
    recordCrossing(save);
    ambushes += ambushAt(save, ROUTE) === null ? 0 : 1;
  }
  return ambushes;
}

describe("Repousse", () => {
  it("keeps every ambush away for twenty steps, no more", () => {
    let protectedAmbushes = 0;
    let laterAmbushes = 0;
    for (let game = 0; game < 40; game++) {
      const save = saveInJohto();
      save.createdAt = `game ${game}`;
      useLure(save, "repel");
      protectedAmbushes += crossings(save, 20);
      laterAmbushes += crossings(save, 20);
    }
    expect(protectedAmbushes).toBe(0);
    expect(laterAmbushes).toBeGreaterThan(0);
  });

  it("is not wasted while another one works", () => {
    const save = saveInJohto();
    useLure(save, "repel");
    useLure(save, "repel");
    expect(save.bag.repel).toBe(1);
    expect(activeLures(save)).toEqual([{ item: "repel", steps: 20 }]);
    crossings(save, 20);
    expect(canUseLure(save, "repel")).toBe(true);
    expect(activeLures(save)).toEqual([]);
  });
});

describe("Miel", () => {
  it("brings an evolved one, and is spent with it only", () => {
    const save = saveInJohto();
    useLure(save, "honey");
    const random = createPrng(3);
    const groups = Array.from({ length: 50 }, () => rollWildFoes(save, ROUTE, random));
    expect(groups.every((foes) => foes.some(({ isElder }) => isElder === true))).toBe(true);

    spendHoney(save, [{ species: "sentret", level: 20 }]);
    expect(activeLures(save)).toEqual([{ item: "honey" }]);
    spendHoney(save, groups[0] ?? []);
    expect(activeLures(save)).toEqual([]);
  });
});

describe("Flûtes", () => {
  const groupsWith = (flute: "white-flute" | "black-flute") => {
    const save = saveInJohto();
    toggleFlute(save, flute);
    const random = createPrng(5);
    return Array.from({ length: 400 }, () => rollWildFoes(save, ROUTE, random));
  };

  it("brings hordes with the white one, and single ones with the black one", () => {
    expect(groupsWith("white-flute").filter(isHorde).length).toBeGreaterThan(150);
    expect(groupsWith("black-flute").every(({ length }) => length === 1)).toBe(true);
  });

  it("plays one at a time, until put away", () => {
    const save = saveInJohto();
    toggleFlute(save, "white-flute");
    toggleFlute(save, "black-flute");
    expect(activeLures(save)).toEqual([{ item: "black-flute" }]);
    toggleFlute(save, "black-flute");
    expect(activeLures(save)).toEqual([]);
  });
});
