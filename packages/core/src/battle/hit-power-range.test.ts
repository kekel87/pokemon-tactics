import { afterEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { SurvivalGuardKind } from "../enums/survival-guard-kind";
import { playMove, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function forecast(moveId: string, options: Parameters<typeof setupMove>[1] = {}) {
  const preview = setupMove(moveId, options).engine.previewMove("caster", moveId, "foe");
  if (!preview?.damage) {
    throw new Error(`${moveId} has no forecast`);
  }
  return { ...preview, damage: preview.damage };
}

describe("forecast of moves whose hits set the power", () => {
  afterEach(() => vi.restoreAllMocks());

  const cases: [string, string, Partial<PokemonInstance>][] = [
    ["Double Pied", "double-kick", {}],
    ["Balle Graine", "bullet-seed", {}],
    ["Triple Axel", "triple-axel", {}],
    ["Baston", "beat-up", {}],
    ["Cadeau", "present", {}],
    ["Dégommage", "fling", { heldItemId: HeldItemId.RockyHelmet }],
    ["Baston sous Coup d'Main", "beat-up", { helpingHand: true }],
    ["Cadeau sous Coup d'Main", "present", { helpingHand: true }],
  ];

  it.each(cases)("%s: the damage dealt falls inside the forecast", (_name, moveId, caster) => {
    const options = { caster, ally: {} };
    const { damage } = forecast(moveId, options);

    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { foe } = playMove(moveId, options);
    const dealt = foe.maxHp - foe.currentHp;

    expect(dealt).toBeGreaterThan(1);
    expect(dealt).toBeGreaterThanOrEqual(damage.min);
    expect(dealt).toBeLessThanOrEqual(damage.max);
  });

  it("Dé Pipé raises the worst case of Balle Graine to five hits", () => {
    const plain = forecast("bullet-seed").damage;
    const loaded = forecast("bullet-seed", {
      caster: { heldItemId: HeldItemId.LoadedDice },
    }).damage;

    expect(loaded.max).toBe(plain.max);
    expect(loaded.min).toBe((plain.min / 2) * 5);
  });

  it("Triple Axel only promises its first hit, each one rolling its accuracy", () => {
    const { damage } = forecast("triple-axel");
    expect(damage.max).toBeGreaterThan(damage.min * 4);
  });

  it("Multiécaille only softens the first hit", () => {
    const foe = { abilityId: "multiscale" };
    const single = forecast("double-kick", { foe: { ...foe, currentHp: 399 } }).damage;
    const { damage } = forecast("double-kick", { foe });

    expect(damage.max).toBeLessThan(single.max);
    expect(damage.max).toBeGreaterThan(single.max * 0.7);
  });

  it("Cadeau never promises a K.O., since it may heal", () => {
    expect(forecast("present", { foe: { currentHp: 1 } }).damage.min).toBe(0);
  });

  it("weighs Balle Graine on its average number of hits", () => {
    const { damage } = forecast("bullet-seed");
    expect(damage.likely).toBe(Math.floor((damage.max * 3.1) / 5));
    expect(forecast("double-kick").damage.likely).toBe(forecast("double-kick").damage.max);
  });

  it("Baie Zalis only softens the first of two hits", () => {
    const bare = forecast("double-hit").damage;
    const berry = forecast("double-hit", {
      foe: { heldItemId: HeldItemId.ChilanBerry },
    }).damage;
    expect(berry.max).toBeLessThan(bare.max);
    expect(berry.max).toBeGreaterThan(bare.max * 0.7);
  });

  it("Baie Zalis softens no hit when Tension keeps it uneaten", () => {
    const options = {
      caster: { abilityId: "unnerve" },
      foe: { heldItemId: HeldItemId.ChilanBerry },
    };
    const { damage } = forecast("double-hit", options);

    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { foe } = playMove("double-hit", options);
    const dealt = foe.maxHp - foe.currentHp;

    expect(foe.heldItemId).toBe(HeldItemId.ChilanBerry);
    expect(damage).toEqual(forecast("double-hit", {}).damage);
    expect(dealt).toBeGreaterThanOrEqual(damage.min);
    expect(dealt).toBeLessThanOrEqual(damage.max);
  });

  it("Ceinture Force does not hold against a move that surely hits twice", () => {
    const foe = { heldItemId: HeldItemId.FocusSash };
    expect(forecast("tackle", { foe }).survivalGuard).toBe(SurvivalGuardKind.FocusSash);
    expect(forecast("double-kick", { foe }).survivalGuard).toBeNull();
  });
});
