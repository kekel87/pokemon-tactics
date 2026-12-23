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
const roughSkin = { abilityId: "rough-skin" };

describe("Kokiyarme (shell-side-arm)", () => {
  it("touches its target when it is stronger as a physical move, as foreseen", () => {
    const special = { combatStats: { ...combatStats, attack: 60, spAttack: 120 } };
    const physical = playMove("shell-side-arm", { caster: strong, foe: roughSkin });
    expect(foreseenDamage(physical)).toBeGreaterThan(0);
    expect(physical.caster.currentHp).toBeLessThan(400);

    const ranged = playMove("shell-side-arm", { caster: special, foe: roughSkin });
    expect(foreseenDamage(ranged)).toBeGreaterThan(0);
    expect(ranged.caster.currentHp).toBe(400);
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
    const against = (kind: DefensiveKind) =>
      playMove("shell-side-arm", {
        caster: strong,
        foe: { activeDefense: { kind, appliedAtAction: 0 } },
      }).caster.currentHp;
    expect(against(DefensiveKind.Counter)).toBeLessThan(400);
    expect(against(DefensiveKind.MirrorCoat)).toBe(400);
  });

  it("poisons one time in five", () => {
    expect(playMove("shell-side-arm").foe.statusEffects).toEqual([]);
    vi.spyOn(Math, "random").mockReturnValue(0.19);
    expect(playMove("shell-side-arm").foe.statusEffects[0]?.type).toBe(StatusType.Poisoned);
  });
});
