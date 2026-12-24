import { afterEach, describe, expect, it, vi } from "vitest";
import { type PlayedMove, playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

afterEach(() => vi.restoreAllMocks());

// Neither a critical hit, which the forecast leaves out, nor a miss.
const LUCKS = [0.1, 0.3, 0.6, 0.85];

/** What the holder lost, once checked against the forecast. */
function foreseenLoss({ foe, forecast }: PlayedMove): number {
  const lost = foe.maxHp - foe.currentHp;
  const bounds = forecast?.pastClone ?? forecast;
  expect(lost).toBeGreaterThanOrEqual(bounds?.min ?? Number.NaN);
  expect(lost).toBeLessThanOrEqual(bounds?.max ?? Number.NaN);
  return lost;
}

describe("the forecast on a Clone", () => {
  const losses = (
    moveId: string,
    foe: Partial<PokemonInstance>,
    caster: Partial<PokemonInstance> = {},
  ) =>
    LUCKS.map((luck) => {
      vi.spyOn(Math, "random").mockReturnValue(luck);
      return foreseenLoss(playMove(moveId, { caster, foe }));
    });

  it("tells the blow, and that its holder loses nothing, even when it breaks", () => {
    for (const substituteHp of [1, 100]) {
      const { forecast } = playMove("u-turn", { foe: { substituteHp } });
      expect(forecast?.min).toBeGreaterThan(0);
      expect(forecast?.pastClone).toEqual({ min: 0, max: 0, likely: 0 });
      expect(Math.max(...losses("u-turn", { substituteHp }))).toBe(0);
    }
  });

  it.each([
    ["a sound", "hyper-voice", {}],
    ["Infiltration", "tackle", { abilityId: "infiltrator" }],
    ["Nerfs d'Acier", "tackle", { abilityId: "stalwart" }],
  ])("is not in the way of %s", (_name, moveId, caster) => {
    const foe = { substituteHp: 100 };
    expect(playMove(moveId, { caster, foe }).forecast?.pastClone).toBeUndefined();
    expect(Math.min(...losses(moveId, foe, caster))).toBeGreaterThan(0);
  });

  it.each(["double-kick", "triple-axel", "bullet-seed"])(
    "lets the next hits of %s through",
    (id) => {
      for (const substituteHp of [1, 10, 25]) {
        losses(id, { substituteHp });
      }
      expect(Math.max(...losses(id, { substituteHp: 1 }))).toBeGreaterThan(0);
      expect(Math.max(...losses(id, { substituteHp: 400 }))).toBe(0);
    },
  );

  it("finds Multiécaille still whole after the hit that breaks it", () => {
    const foe = { abilityId: "multiscale", revealedAbility: true, substituteHp: 1 };
    expect(Math.min(...losses("double-kick", foe))).toBeGreaterThan(0);
  });
});
