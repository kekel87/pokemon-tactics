import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PokemonType } from "../../enums/pokemon-type";
import { damageTo, playMove, setupMove, ZERO_STAT_STAGES } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const boosted = (): Partial<PokemonInstance> => ({
  statStages: { ...ZERO_STAT_STAGES, attack: 2, defense: 2, speed: -1 },
});

describe("Clepto-Mânes (spectral-thief)", () => {
  it("takes the raised stages, leaves the lowered ones, and tells it before striking", () => {
    const { caster, foe, events } = playMove("spectral-thief", { foe: boosted() });

    expect(caster.statStages).toEqual({ ...ZERO_STAT_STAGES, attack: 2, defense: 2 });
    expect(foe.statStages).toEqual({ ...ZERO_STAT_STAGES, speed: -1 });
    const types = events.map((event) => event.type);
    const theft = types.indexOf(BattleEventType.StatBoostsStolen);
    expect(theft).toBeGreaterThan(-1);
    expect(theft).toBeLessThan(types.indexOf(BattleEventType.DamageDealt));
  });

  it("strikes with what it took, as forecast, and the forecast takes nothing", () => {
    const { engine, state } = setupMove("spectral-thief", { foe: boosted() });
    const forecast = engine.estimateDamage("caster", "spectral-thief", "foe");
    expect(state.pokemon.get("foe")?.statStages).toEqual(boosted().statStages);
    expect(state.pokemon.get("caster")?.statStages).toEqual(ZERO_STAT_STAGES);

    const dealt = damageTo(playMove("spectral-thief", { foe: boosted() }).events, "foe");
    expect(dealt).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(dealt).toBeGreaterThan(damageTo(playMove("spectral-thief").events, "foe") * 1.8);
  });

  it("goes through a Clone", () => {
    const { caster, foe } = playMove("spectral-thief", {
      foe: { ...boosted(), substituteHp: 100 },
    });
    expect(caster.statStages.attack).toBe(2);
    expect(foe.currentHp).toBeLessThan(400);
    expect(foe.substituteHp).toBe(100);
  });

  it("takes nothing from Abri or a Normal type", () => {
    for (const guard of [
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      { typeOverride: [PokemonType.Normal] },
    ]) {
      const { caster, foe } = playMove("spectral-thief", { foe: { ...boosted(), ...guard } });
      expect(caster.statStages).toEqual(ZERO_STAT_STAGES);
      expect(foe.statStages.attack).toBe(2);
    }
  });

  it("is not held back by Corps Sain, and Contestation turns the gain into a loss", () => {
    const fromClearBody = playMove("spectral-thief", {
      foe: { ...boosted(), abilityId: "clear-body" },
    });
    expect(fromClearBody.caster.statStages.attack).toBe(2);
    expect(fromClearBody.foe.statStages.attack).toBe(0);

    const contrary = playMove("spectral-thief", {
      caster: { abilityId: "contrary" },
      foe: boosted(),
    });
    expect(contrary.caster.statStages.attack).toBe(-2);
    expect(contrary.foe.statStages.attack).toBe(0);
  });
});
