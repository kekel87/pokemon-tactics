import { describe, expect, it } from "vitest";
import { captureProbability } from "./capture";
import { experienceYield } from "./experience";
import { experienceForLevel, GrowthRate, levelForExperience } from "./growth-rate";
import {
  movesKnownAtLevel,
  movesLearnedBetween,
  movesLearnedOnEvolving,
  trainerMovesAtLevel,
} from "./level-up-moves";

describe("growth rates", () => {
  it("matches the official totals at level 100", () => {
    expect(experienceForLevel(GrowthRate.Fast, 100)).toBe(800000);
    expect(experienceForLevel(GrowthRate.Medium, 100)).toBe(1000000);
    expect(experienceForLevel(GrowthRate.MediumSlow, 100)).toBe(1059860);
    expect(experienceForLevel(GrowthRate.Slow, 100)).toBe(1250000);
    expect(experienceForLevel(GrowthRate.Erratic, 100)).toBe(600000);
    expect(experienceForLevel(GrowthRate.Fluctuating, 100)).toBe(1640000);
  });

  it("matches medium-slow at level 5 (starter)", () => {
    expect(experienceForLevel(GrowthRate.MediumSlow, 5)).toBe(135);
  });

  it("round-trips experience and level", () => {
    for (const rate of Object.values(GrowthRate)) {
      for (const level of [1, 2, 5, 16, 36, 99, 100]) {
        expect(levelForExperience(rate, experienceForLevel(rate, level))).toBe(level);
      }
    }
  });
});

describe("experienceYield", () => {
  it("gives the canon value and the trainer bonus", () => {
    expect(experienceYield(50, 3, false)).toBe(21);
    expect(experienceYield(50, 3, true)).toBe(32);
  });
});

describe("captureProbability", () => {
  const base = { maxHp: 100, catchRate: 255, ballBonus: 1, statusBonus: 1 };

  it("almost always catches a 255 catch-rate mon at 1 HP", () => {
    expect(captureProbability({ ...base, currentHp: 1 })).toBeGreaterThan(0.99);
  });

  it("is harder at full HP and with a low catch rate", () => {
    const full = captureProbability({ ...base, catchRate: 45, currentHp: 100 });
    const low = captureProbability({ ...base, catchRate: 45, currentHp: 10 });
    expect(full).toBeGreaterThan(0);
    expect(full).toBeLessThan(low);
    expect(low).toBeLessThan(1);
  });
});

describe("level-up moves", () => {
  const learnset = [
    { level: 1, moveId: "tackle" },
    { level: 1, moveId: "growl" },
    { level: 3, moveId: "vine-whip" },
    { level: 6, moveId: "growth" },
    { level: 9, moveId: "leech-seed" },
    { level: 12, moveId: "razor-leaf" },
  ];
  const all = () => true;

  it("keeps the last four learned", () => {
    expect(movesKnownAtLevel(learnset, 10, all)).toEqual([
      "growl",
      "vine-whip",
      "growth",
      "leech-seed",
    ]);
  });

  it("skips moves the engine cannot play", () => {
    expect(movesKnownAtLevel(learnset, 5, (id) => id !== "growl")).toEqual(["tackle", "vine-whip"]);
  });

  it("gives a trainer's Pokémon its last attack in place of its oldest move, only when it has none", () => {
    const attacks = (...ids: string[]) => {
      return (moveId: string) => ids.includes(moveId);
    };

    expect(trainerMovesAtLevel(learnset, 10, all, attacks("tackle"))).toEqual([
      "tackle",
      "vine-whip",
      "growth",
      "leech-seed",
    ]);
    expect(trainerMovesAtLevel(learnset, 10, all, attacks("tackle", "vine-whip"))).toEqual(
      movesKnownAtLevel(learnset, 10, all),
    );
    expect(trainerMovesAtLevel(learnset, 10, all, attacks("razor-leaf"))).toEqual(
      movesKnownAtLevel(learnset, 10, all),
    );
  });

  it("lists moves learned between two levels", () => {
    expect(movesLearnedBetween(learnset, 5, 12, all)).toEqual([
      "growth",
      "leech-seed",
      "razor-leaf",
    ]);
  });

  it("offers an evolved Pokémon the moves of its evolution, then those of its level", () => {
    const evolved = [
      { level: 0, moveId: "petal-blizzard" },
      { level: 1, moveId: "tackle" },
      { level: 30, moveId: "sweet-scent" },
      { level: 32, moveId: "synthesis" },
      { level: 37, moveId: "worry-seed" },
    ];

    expect(movesLearnedOnEvolving(evolved, 32, all)).toEqual(["petal-blizzard", "synthesis"]);
    expect(movesLearnedOnEvolving(evolved, 33, (id) => id !== "petal-blizzard")).toEqual([]);
  });
});
