import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../enums/pokemon-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, playMove, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

interface Case {
  readonly caster?: Partial<PokemonInstance>;
  readonly foe?: Partial<PokemonInstance>;
  readonly ally?: Partial<PokemonInstance>;
  readonly at?: Position;
}

function forecastOf(moveId: string, options: Case = {}) {
  const targetId = options.at === CASTER_TILE ? "caster" : options.at ? "ally" : "foe";
  return setupMove(moveId, options).engine.previewUserHpLoss(
    "caster",
    moveId,
    [targetId],
    options.at,
  );
}

function lossOf(moveId: string, options: Case = {}): number {
  return (options.caster?.currentHp ?? 400) - playMove(moveId, options).caster.currentHp;
}

const GHOST = { typeOverride: [PokemonType.Ghost] };

describe("BattleEngine.previewUserHpLoss", () => {
  it.each<[string, string, Case, number]>([
    ["Caboche-Kaboum", "mind-blown", {}, 200],
    ["Caboche-Kaboum below half its HP", "mind-blown", { caster: { currentHp: 120 } }, 120],
    ["Métalaser", "steel-beam", {}, 200],
    ["Métalaser with Tête de Roc", "steel-beam", { caster: { abilityId: "rock-head" } }, 200],
    ["Cognobidon", "belly-drum", { at: CASTER_TILE }, 200],
    ["Clone", "substitute", { at: CASTER_TILE }, 100],
    ["Queulonage", "shed-tail", { ally: {}, at: ALLY_TILE }, 200],
    ["Malédiction of a Ghost", "curse", { caster: GHOST }, 200],
    ["Souvenir", "memento", {}, 400],
    ["Tout ou Rien", "final-gambit", {}, 400],
  ])("tells what %s really costs", (_name, moveId, options, cost) => {
    expect(forecastOf(moveId, options)).toEqual({ min: cost, max: cost });
    expect(lossOf(moveId, options)).toBe(cost);
  });

  it.each<[string, string, Case]>([
    ["an ordinary attack", "tackle", {}],
    ["Garde Magik", "mind-blown", { caster: { abilityId: "magic-guard" } }],
    ["Tête de Roc on a recoil", "double-edge", { caster: { abilityId: "rock-head" } }],
    ["a recoil on an immune target", "double-edge", { foe: GHOST }],
    ["Tout ou Rien on an immune target", "final-gambit", { foe: GHOST }],
    ["Clone when it can't be paid", "substitute", { caster: { currentHp: 100 }, at: CASTER_TILE }],
    ["Malédiction of any other type", "curse", { at: CASTER_TILE }],
  ])("is null for %s", (_name, moveId, options) => {
    expect(forecastOf(moveId, options)).toBeNull();
    expect(lossOf(moveId, options)).toBe(0);
  });

  it("frames the recoil of Damoclès, down to the HP the target has left", () => {
    const forecast = forecastOf("double-edge");
    const loss = lossOf("double-edge");
    expect(loss).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(loss).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(forecastOf("double-edge", { foe: { currentHp: 9 } })).toEqual({ min: 3, max: 3 });
  });

  it.each([
    ["explosion", CASTER_TILE],
    ["mind-blown", undefined],
  ])("%s costs and does nothing beside a Moiteur already seen", (moveId, at) => {
    const readings = (foe: Partial<PokemonInstance>) => {
      const { engine } = setupMove(moveId, { foe: { abilityId: "damp", ...foe }, at });
      return [
        engine.previewUserHpLoss("caster", moveId, ["foe"], at ?? FOE_TILE),
        engine.estimateDamage("caster", moveId, "foe", at ?? FOE_TILE)?.effectiveness,
      ];
    };
    expect(readings({ revealedAbility: true })).toEqual([null, 0]);
    expect(readings({})).toEqual([expect.anything(), 1]);
    expect(lossOf(moveId, { foe: { abilityId: "damp" }, at })).toBe(0);
  });
});
