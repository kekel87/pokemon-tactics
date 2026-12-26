import { experienceForLevel, GrowthRate, levelForExperience } from "@pokemon-tactic/core";
import { AdventureRegionId, ALOLA_REGION, badgesOf, KANTO_REGION } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rollWildFoes } from "../story/storyline";
import { applyAdventureOutcome } from "./adventure-combat";
import { createOwnedPokemon } from "./adventure-save";
import {
  BALANCES,
  type BalanceName,
  catchUpFactor,
  experienceAfter,
  experienceCatchingUp,
  experienceDivisor,
  experienceFor,
  foeLevel,
  gapExperienceYield,
  regionsDone,
  requirementFactor,
  risenFoe,
  squeezedLevel,
  teamLevel,
  useBalance,
} from "./balance";
import { mayDisobey } from "./obedience";
import { travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

const NAMES = Object.keys(BALANCES) as BalanceName[];

afterEach(() => useBalance("actuel"));

describe("balance under trial", () => {
  it.each(NAMES.filter((name) => !name.startsWith("essai-cout-bas")))(
    "%s changes nothing in a first region",
    (name) => {
      const save = buildTestSave("johto-sandra");
      const wild = rollWildFoes(save, "route-29-1", () => 0.5);
      useBalance(name);

      expect(rollWildFoes(save, "route-29-1", () => 0.5)).toEqual(wild);
      expect(foeLevel(save, 40)).toBe(40);
    },
  );

  it("goes the given share of the way to level 100 after eight badges elsewhere", () => {
    expect([10, 50, 100].map((level) => squeezedLevel(level, 8, 1 / 2))).toEqual([55, 75, 100]);
    expect([10, 50, 100].map((level) => squeezedLevel(level, 8, 1 / 3))).toEqual([40, 67, 100]);
    expect([0, 4, 8, 16].map((badges) => squeezedLevel(10, badges, 1 / 2))).toEqual([
      10, 40, 55, 70,
    ]);
  });

  it("raises the foes of the second region and lets the old team obey", () => {
    const save = buildTestSave("johto-apres-kanto");
    const [first] = save.team;
    if (first === undefined) {
      throw new Error("empty team");
    }
    expect(mayDisobey(save, first)).toBe(true);
    useBalance("essai");

    expect(mayDisobey(save, first)).toBe(false);
    expect(risenFoe(save, { species: "pidgey", level: 9 })).toEqual({
      species: "pidgeot",
      level: 55,
    });
    expect(rollWildFoes(save, "route-29-1", () => 0.5)[0]?.level).toBeGreaterThan(50);
  });

  it("keeps a later region in a narrow band that climbs with the regions done", () => {
    useBalance("essai-pente");
    const save = buildTestSave("johto-apres-kanto");
    const levels = () => [2, 25, 50].map((level) => foeLevel(save, level));
    const second = levels();

    expect(second).toEqual([40, 48, 58]);
    save.badges.push(...badgesOf(ALOLA_REGION.story));
    expect(regionsDone(save)).toBe(2);
    expect(levels()[0]).toBeGreaterThan(second[0] ?? 0);
    expect(foeLevel(save, 78)).toBeLessThanOrEqual(100);
  });

  it("makes each level dearer above the band, never below it", () => {
    const save = buildTestSave("johto-apres-kanto");
    const { band } = BALANCES["essai-pente"];
    const divisors = [40, 60, 70, 71].map((level) => experienceDivisor(save, band, level));

    expect(divisors.slice(0, 2)).toEqual([1, 1]);
    expect((divisors[3] ?? 0) / (divisors[2] ?? 1)).toBeCloseTo(band.growth);
  });

  it("keeps the whole gain and makes each level dearer", () => {
    const save = buildTestSave("johto-apres-kanto");
    const rate = GrowthRate.Medium;
    const spent = (level: number) =>
      experienceForLevel(rate, level + 1) - experienceForLevel(rate, level);
    expect(experienceAfter(save, rate, 1000, 5000)).toBe(6000);
    useBalance("essai-cout");

    expect(experienceAfter(save, rate, 1000, 5000)).toBe(6000);
    const factor = requirementFactor(save, 80);
    expect(factor).toBeGreaterThan(4);
    const price = Math.ceil(spent(80) * factor);
    expect(
      levelForExperience(rate, experienceAfter(save, rate, experienceForLevel(rate, 80), price)),
    ).toBe(81);
    expect(experienceFor(save, [{ species: "pidgeot", level: 55 }], true, 5)).toBe(
      experienceFor(save, [{ species: "pidgeot", level: 55 }], true, 99),
    );
  });

  it("lowers a whole first region when asked to", () => {
    useBalance("essai-cout-bas");
    const save = buildTestSave("johto-sandra");

    expect(foeLevel(save, 5)).toBe(5);
    expect(foeLevel(save, 50)).toBe(28);
  });

  describe("helping the late ones catch up", () => {
    const rate = GrowthRate.Medium;
    const TEAM = 40;
    const after = (level: number, gained: number, save = buildTestSave("johto-apres-kanto")) =>
      experienceCatchingUp(save, rate, experienceForLevel(rate, level), gained, TEAM);
    const normal = (level: number, gained: number) =>
      experienceAfter(
        buildTestSave("johto-apres-kanto"),
        rate,
        experienceForLevel(rate, level),
        gained,
      );
    beforeEach(() => useBalance("essai-cout-bas-pouce"));

    it("takes the mean of the three strongest as the level of the team", () => {
      expect(teamLevel([5, 42, 30, 39, 39].map((level) => ({ level })))).toBe(40);
      expect(teamLevel([{ level: 5 }])).toBe(5);
    });

    it("multiplies the gain by the gap, 20 % a level", () => {
      expect(after(30, 1000)).toBe(normal(30, 3000));
      expect(after(35, 1000)).toBe(normal(35, 2000));
    });

    it("gives nothing more to those at the level of the team or above", () => {
      expect(after(40, 1000)).toBe(normal(40, 1000));
      expect(after(60, 1000)).toBe(normal(60, 1000));
    });

    it("never lifts anyone by more than five levels a battle, nor above the team", () => {
      expect(levelForExperience(rate, after(5, 3000))).toBe(10);
      expect(levelForExperience(rate, after(38, 30_000))).toBe(40);
    });

    it("never gives less than the normal gain", () => {
      for (const level of [5, 20, 39, 40, 80]) {
        for (const gained of [0, 10, 5000, 1_000_000]) {
          expect(after(level, gained)).toBeGreaterThanOrEqual(normal(level, gained));
        }
      }
    });

    it("leaves a first region as it is without the help", () => {
      const save = buildTestSave("johto-sandra");
      const helped = after(5, 1000, save);
      useBalance("essai-cout-bas");
      expect(helped).toBe(after(5, 1000, save));
    });

    it("asks a late one the price of the games: the better of the two helps, or both", () => {
      const start = experienceForLevel(rate, 38);
      useBalance("essai-cout-bas-prix");
      expect(after(38, 1000)).toBe(start + 1000);
      expect(after(5, 100)).toBe(normal(5, 800));
      useBalance("essai-cout-bas-pouce-prix");
      expect(after(38, 1000)).toBe(start + 1400);
      expect(levelForExperience(rate, after(38, 30_000))).toBe(40);
      expect(after(40, 1000)).toBe(normal(40, 1000));
    });

    it("tells how many times its gain a late one received", () => {
      const save = buildTestSave("johto-apres-kanto");
      const before = experienceForLevel(rate, 30);
      expect(
        catchUpFactor(save, rate, { before, after: after(30, 1000), gained: 1000 }),
      ).toBeCloseTo(3, 1);
      expect(
        catchUpFactor(save, rate, { before, after: normal(30, 1000), gained: 1000 }),
      ).toBeCloseTo(1, 1);
    });

    it("lifts a newcomer after a real battle and leaves the leaders their gain", () => {
      const levelsAfter = (name: BalanceName) => {
        useBalance(name);
        const save = buildTestSave("johto-apres-kanto");
        const newcomer = createOwnedPokemon(save, "cyndaquil", 5, () => 0.5);
        save.team = [...save.team.slice(0, 5), newcomer];
        applyAdventureOutcome(save, {
          encounter: { kind: "wild", nodeId: "route-29-1", foes: [] },
          won: true,
          fled: false,
          quit: false,
          playerHp: {},
          defeated: [{ species: "hoothoot", level: 26 }],
          captured: [],
          bag: {},
        });
        const strongest = save.team
          .filter((pokemon) => pokemon !== newcomer)
          .sort((a, b) => b.level - a.level)[0];
        return { newcomer: newcomer.level, strongest: strongest?.experience };
      };
      const without = levelsAfter("essai-cout-bas");
      const helped = levelsAfter("essai-cout-bas-pouce");

      expect(helped.newcomer).toBe(10);
      expect(helped.newcomer).toBeGreaterThan(without.newcomer);
      expect(helped.strongest).toBe(without.strongest);
    });
  });

  it("scales experience with the level gap, as the recent games do", () => {
    expect(gapExperienceYield(100, 50, 50)).toBe(1001);
    expect(gapExperienceYield(100, 50, 80)).toBeLessThan(600);
    expect(gapExperienceYield(100, 50, 20)).toBeGreaterThan(1500);
  });

  it("gives each Pokémon its own share once abroad, the same to all in a first region", () => {
    useBalance("essai-ecart");
    const gainsOf = (save: ReturnType<typeof buildTestSave>) => {
      const before = save.team.map(({ experience }) => experience);
      applyAdventureOutcome(save, {
        encounter: { kind: "wild", nodeId: "route-29-1", foes: [] },
        won: true,
        fled: false,
        quit: false,
        playerHp: {},
        defeated: [{ species: "pidgeot", level: 55 }],
        captured: [],
        bag: {},
      });
      return save.team.map(({ experience }, index) => experience - (before[index] ?? 0));
    };

    expect(new Set(gainsOf(buildTestSave("kanto-fini"))).size).toBe(1);
    expect(new Set(gainsOf(buildTestSave("johto-apres-kanto"))).size).toBeGreaterThan(1);
  });

  it("follows the badges won elsewhere, not those of the region", () => {
    useBalance("essai");
    const save = buildTestSave("pierre-apres-johto");
    const before = foeLevel(save, 12);
    save.badges.push(...Object.values(KANTO_REGION.story.badgeOfLeader));

    expect(foeLevel(save, 12)).toBe(before);
    travelToRegion(save, AdventureRegionId.Johto);
    expect(foeLevel(save, 12)).toBe(56);
  });
});
