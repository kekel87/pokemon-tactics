import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { StatusType } from "../../enums/status-type";
import { damageTo, MockPokemon, playMove, setupMove, ZERO_STAT_STAGES } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const balanced: Partial<PokemonInstance> = {
  combatStats: { ...MockPokemon.base.combatStats, attack: 100, spAttack: 100 },
};
const raised = (stat: "attack" | "spAttack"): Partial<PokemonInstance> => ({
  ...balanced,
  statStages: { ...ZERO_STAT_STAGES, [stat]: 1 },
});
const counter = { activeDefense: { kind: DefensiveKind.Counter, appliedAtAction: 0 } };

/** Riposte only sends a physical hit back. */
function isPhysical(caster: Partial<PokemonInstance>): boolean {
  return playMove("photon-geyser", { caster, foe: counter }).caster.currentHp < 400;
}

describe("Photo-Geyser (photon-geyser)", () => {
  it("turns physical when Attack is the stronger, stages included", () => {
    expect(isPhysical(raised("attack"))).toBe(true);
    expect(isPhysical(raised("spAttack"))).toBe(false);
    expect(isPhysical(balanced)).toBe(false);
  });

  it("strikes the matching defense, as forecast", () => {
    const foe = {
      combatStats: { ...MockPokemon.base.combatStats, defense: 50, spDefense: 200 },
    };
    const dealt = (caster: Partial<PokemonInstance>) => {
      const { engine } = setupMove("photon-geyser", { caster, foe });
      const forecast = engine.estimateDamage("caster", "photon-geyser", "foe");
      const damage = damageTo(playMove("photon-geyser", { caster, foe }).events, "foe");
      expect(damage).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
      expect(damage).toBeLessThanOrEqual(forecast?.max ?? 0);
      return damage;
    };
    expect(dealt(raised("attack"))).toBeGreaterThan(dealt(raised("spAttack")) * 2);
  });

  it("is halved by a burn only when physical, and the tooltip knows it", () => {
    const burned = { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] };
    const isHalved = (caster: Partial<PokemonInstance>) =>
      setupMove("photon-geyser", {
        caster: { ...caster, ...burned },
      }).engine.previewCasterMoveContext("caster", "photon-geyser")?.burnHalvesDamage;

    expect(isHalved(raised("attack"))).toBe(true);
    expect(isHalved(raised("spAttack"))).toBe(false);
  });

  it("goes through Multiécaille", () => {
    const dealt = (abilityId?: string) =>
      damageTo(playMove("photon-geyser", { foe: { abilityId } }).events, "foe");
    expect(dealt("multiscale")).toBe(dealt());
  });
});
