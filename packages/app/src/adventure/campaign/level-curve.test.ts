import { experienceForLevel, GrowthRate, levelForExperience } from "@pokemon-tactic/core";
import { AdventureRegionId, badgesOf } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ALL_REGIONS, REGIONS } from "../story/regions";
import {
  catchUpFactor,
  experienceAfter,
  experienceCatchingUp,
  foeLevel,
  giftLevel,
  levelPrice,
  REGION_END_LEVELS,
  regionMasterLevel,
  regionsDoneElsewhere,
  risenFoe,
  risenRematchFoe,
  risenWild,
  teamLevel,
} from "./level-curve";
import { travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

const { Hoenn, Johto, Kanto, Sinnoh } = AdventureRegionId;
/** Ce que l'équipe atteint à la fin de chaque région (decision-1358). */
const TARGETS = [42, 55, 64, 72, 79, 85, 90, 94, 97, 100];
const rate = GrowthRate.Medium;

/** Une partie qui commence `here`, ces badges en poche. */
function saveIn(here: AdventureRegionId, badges: readonly string[] = []) {
  const save = buildTestSave("kanto-fini");
  save.badges = [...badges];
  if (here !== save.region) {
    travelToRegion(save, here);
  }
  return save;
}

const badgesIn = (region: AdventureRegionId, count?: number): string[] =>
  badgesOf(REGIONS[region].story).slice(0, count);

const masterOf = (save: ReturnType<typeof saveIn>): number =>
  foeLevel(save, regionMasterLevel(save));

describe("the level of the foes", () => {
  it.each(ALL_REGIONS.map(({ id }) => id))(
    "starts %s at the levels of the games and ends it under 40, as a first region",
    (region) => {
      const save = saveIn(region);

      expect([2, 5].map((level) => foeLevel(save, level))).toEqual([2, 5]);
      expect(masterOf(save)).toBeGreaterThan(25);
      expect(masterOf(save)).toBeLessThan(REGION_END_LEVELS[0]);
    },
  );

  it("raises every Master above the one before, and under the team that beats them", () => {
    const save = saveIn(Johto, badgesIn(Kanto));
    const masters = [masterOf(save)];
    for (const { id } of ALL_REGIONS) {
      if (id !== Kanto && id !== Johto) {
        save.badges.push(...badgesIn(id));
        masters.push(masterOf(save));
      }
    }

    expect(masters).toHaveLength(8);
    masters.forEach((master, index) => {
      expect(master).toBeLessThan(TARGETS[index + 1] ?? 0);
      expect(master).toBeGreaterThan(masters[index - 1] ?? 0);
    });
  });

  it("counts a region begun for the share of its badges, whatever the order", () => {
    const half = [...badgesIn(Kanto), ...badgesIn(Johto, 4), ...badgesIn(Hoenn, 4)];
    const mixed = saveIn(Sinnoh, half);
    const inOrder = saveIn(Sinnoh, [...badgesIn(Kanto), ...badgesIn(Hoenn)]);

    expect(regionsDoneElsewhere(mixed)).toBe(2);
    expect(foeLevel(mixed, 30)).toBe(foeLevel(inOrder, 30));
  });

  it("raises a region left halfway once other badges are won, not with its own", () => {
    const save = saveIn(Johto, [...badgesIn(Kanto), ...badgesIn(Johto, 4)]);
    const left = foeLevel(save, 30);
    save.badges.push(...badgesIn(Johto));
    expect(foeLevel(save, 30)).toBe(left);
    save.badges.push(...badgesIn(Hoenn));
    expect(foeLevel(save, 30)).toBeGreaterThan(left);
  });

  it("evolves a foe raised above its level, and never turns one back", () => {
    const abroad = saveIn(
      Johto,
      ALL_REGIONS.flatMap(({ id }) => (id === Johto ? [] : badgesIn(id))),
    );
    expect(risenFoe(abroad, { species: "pidgey", level: 9 }).species).toBe("pidgeot");

    // Les six Magicarpe de niveau 60 du Pêcheur Mick, à Unys, sont une blague du jeu.
    expect(risenFoe(abroad, { species: "magikarp", level: 60 }).species).toBe("magikarp");
    expect(risenFoe(abroad, { species: "magikarp", level: 27 }).species).toBe("gyarados");

    const first = saveIn(Kanto);
    const dragonite = risenFoe(first, { species: "dragonite", level: 62 });
    expect(dragonite.species).toBe("dragonite");
    expect(dragonite.level).toBeLessThan(55);
  });

  it("raises a wild one without evolving it: its first stage must still be found", () => {
    const abroad = saveIn(Johto, badgesIn(Kanto));
    const sentret = risenWild(abroad, { species: "sentret", level: 3 });

    expect(sentret.species).toBe("sentret");
    expect(sentret.level).toBeGreaterThan(25);
  });
});

describe("a rematch", () => {
  it("meets the team at its own level, whatever the number of regions finished", () => {
    for (const count of [1, 3, 6]) {
      const finished = ALL_REGIONS.slice(0, count);
      const save = saveIn(
        Kanto,
        finished.flatMap(({ id }) => badgesIn(id)),
      );
      const { level } = risenRematchFoe(save, {
        species: "dragonite",
        level: regionMasterLevel(save),
      });

      expect(level).toBe(REGION_END_LEVELS[count - 1]);
    }
  });
});

describe("the level of a gift", () => {
  it("follows a first region down, and never goes above the games", () => {
    expect(giftLevel(saveIn(Kanto), 25)).toBeLessThan(25);
    expect(giftLevel(saveIn(Kanto), 5)).toBe(5);
    expect(giftLevel(saveIn(Johto, badgesIn(Kanto)), 15)).toBe(15);
  });
});

describe("the price of a level", () => {
  it("keeps the whole gain and makes each level dearer", () => {
    expect(levelPrice(50)).toBeGreaterThan(levelPrice(10));
    const start = experienceForLevel(rate, 50);
    const needed = Math.ceil((experienceForLevel(rate, 51) - start) * levelPrice(50));

    expect(levelForExperience(rate, experienceAfter(rate, start, needed - 10))).toBe(50);
    expect(levelForExperience(rate, experienceAfter(rate, start, needed))).toBe(51);
  });

  it("never asks a region for more than three times the effort of another, a tenth one included", () => {
    const priceTo = (goal: number) =>
      Array.from({ length: goal - 5 }, (_, index) => index + 5).reduce(
        (sum, level) =>
          sum +
          (experienceForLevel(rate, level + 1) - experienceForLevel(rate, level)) *
            levelPrice(level),
        0,
      );
    const efforts = TARGETS.slice(1).map(
      (target, index) =>
        (priceTo(target) - priceTo(TARGETS[index] ?? 0)) / (REGION_END_LEVELS[index + 1] ?? 1),
    );

    expect(Math.max(...efforts) / Math.min(...efforts)).toBeLessThan(3);
  });
});

describe("helping the late ones catch up", () => {
  const TEAM = 40;
  const abroad = saveIn(Johto, badgesIn(Kanto));
  const after = (level: number, gained: number, save = abroad) =>
    experienceCatchingUp(save, rate, experienceForLevel(rate, level), gained, TEAM);
  const normal = (level: number, gained: number) =>
    experienceAfter(rate, experienceForLevel(rate, level), gained);

  it("takes the mean of the three strongest as the level of the team", () => {
    expect(teamLevel([5, 42, 30, 39, 39].map((level) => ({ level })))).toBe(40);
    expect(teamLevel([{ level: 5 }])).toBe(5);
  });

  it("gives a late one 20 % more a level, at the price of the games", () => {
    expect(after(38, 1000)).toBe(experienceForLevel(rate, 38) + 1400);
  });

  it("gives nothing more at the level of the team, above it, or in a first region", () => {
    expect(after(40, 1000)).toBe(normal(40, 1000));
    expect(after(60, 1000)).toBe(normal(60, 1000));
    expect(after(5, 1000, saveIn(Kanto))).toBe(normal(5, 1000));
  });

  it("never lifts anyone by more than five levels a battle, nor above the team", () => {
    expect(levelForExperience(rate, after(5, 1500))).toBe(10);
    expect(levelForExperience(rate, after(38, 30_000))).toBe(40);
  });

  it("never gives less than the normal gain", () => {
    for (const level of [5, 20, 39, 40, 80]) {
      for (const gained of [0, 10, 5000, 1_000_000]) {
        expect(after(level, gained)).toBeGreaterThanOrEqual(normal(level, gained));
      }
    }
  });

  it("tells how many times its gain a late one received", () => {
    const before = experienceForLevel(rate, 30);
    const factor = (end: number) => catchUpFactor(rate, { before, after: end, gained: 1000 });

    expect(factor(normal(30, 1000))).toBeCloseTo(1, 1);
    expect(factor(after(30, 1000))).toBeGreaterThan(3);
  });
});
