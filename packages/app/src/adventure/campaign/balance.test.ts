import { AdventureRegionId, KANTO_REGION } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it } from "vitest";
import { rollWildFoes } from "../story/storyline";
import { applyAdventureOutcome } from "./adventure-combat";
import {
  BALANCES,
  type BalanceName,
  foeLevel,
  gapExperienceYield,
  risenFoe,
  squeezedLevel,
  useBalance,
} from "./balance";
import { mayDisobey } from "./obedience";
import { travelToRegion } from "./region-travel";
import { buildTestSave } from "./test-saves";

const NAMES = Object.keys(BALANCES) as BalanceName[];

afterEach(() => useBalance("actuel"));

describe("balance under trial", () => {
  it.each(NAMES)("%s changes nothing in a first region", (name) => {
    const save = buildTestSave("johto-sandra");
    const wild = rollWildFoes(save, "route-29-1", () => 0.5);
    useBalance(name);

    expect(rollWildFoes(save, "route-29-1", () => 0.5)).toEqual(wild);
    expect(foeLevel(save, 40)).toBe(40);
  });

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
