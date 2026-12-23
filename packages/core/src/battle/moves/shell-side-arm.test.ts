import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { foreseenDamage, MockPokemon, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const { combatStats, statStages } = MockPokemon.base;
const strong = { combatStats: { ...combatStats, attack: 120, spAttack: 60 } };
const gifted = { combatStats: { ...combatStats, attack: 60, spAttack: 120 } };
const roughSkin = { abilityId: "rough-skin" };

describe("Kokiyarme (shell-side-arm)", () => {
  it("touches its target when it is stronger as a physical move, as foreseen", () => {
    const physical = playMove("shell-side-arm", { caster: strong, foe: roughSkin });
    expect(foreseenDamage(physical)).toBeGreaterThan(0);
    expect(physical.caster.currentHp).toBeLessThan(400);

    const ranged = playMove("shell-side-arm", { caster: gifted, foe: roughSkin });
    expect(foreseenDamage(ranged)).toBeGreaterThan(0);
    expect(ranged.caster.currentHp).toBe(400);
  });

  it("touches nobody with Longue Portée, goes through Abri with Poing Invisible", () => {
    const caster = { ...strong, abilityId: "long-reach" };
    expect(playMove("shell-side-arm", { caster, foe: roughSkin }).caster.currentHp).toBe(400);

    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const throughProtect = (abilityId?: string) =>
      playMove("shell-side-arm", { caster: { ...strong, abilityId }, foe: { activeDefense } }).foe
        .currentHp;
    expect(throughProtect("unseen-fist")).toBeLessThan(400);
    expect(throughProtect()).toBe(400);
  });

  it("counts the stat stages of both sides", () => {
    const hardened = { statStages: { ...statStages, [StatName.Defense]: 6 } };
    const { caster } = playMove("shell-side-arm", {
      caster: strong,
      foe: { ...roughSkin, ...hardened },
    });
    expect(caster.currentHp).toBe(400);
  });

  it("is sent back by Riposte when physical, by Voile Miroir when special", () => {
    const against = (kind: DefensiveKind, caster = strong) =>
      playMove("shell-side-arm", {
        caster,
        foe: { activeDefense: { kind, appliedAtAction: 0 } },
      }).caster.currentHp;
    expect(against(DefensiveKind.Counter)).toBeLessThan(400);
    expect(against(DefensiveKind.MirrorCoat)).toBe(400);
    expect(against(DefensiveKind.Counter, gifted)).toBe(400);
    expect(against(DefensiveKind.MirrorCoat, gifted)).toBeLessThan(400);
  });

  it("poisons one time in five", () => {
    expect(playMove("shell-side-arm").foe.statusEffects).toEqual([]);
    vi.spyOn(Math, "random").mockReturnValue(0.19);
    expect(playMove("shell-side-arm").foe.statusEffects[0]?.type).toBe(StatusType.Poisoned);
  });
});
