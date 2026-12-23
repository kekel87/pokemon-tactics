import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, damageTo, playMove, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const burned: Partial<PokemonInstance> = {
  statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
};
const at = CASTER_TILE;

describe("Aria de l'Écume (sparkling-aria)", () => {
  it("strikes everyone around and heals their burns, allies included", () => {
    const { ally, foe } = playMove("sparkling-aria", { at, foe: burned, ally: burned });

    for (const mon of [foe, ally()]) {
      expect(mon.currentHp).toBeLessThan(400);
      expect(mon.statusEffects).toEqual([]);
    }
  });

  it("leaves other ailments alone, and the burn of its own user", () => {
    const { caster, foe } = playMove("sparkling-aria", {
      at,
      caster: burned,
      foe: { statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] },
    });
    expect(foe.statusEffects).toHaveLength(1);
    expect(caster.statusEffects).toHaveLength(1);
  });

  it("goes through a Clone, burn included, not through Abri", () => {
    const onClone = playMove("sparkling-aria", { at, foe: { ...burned, substituteHp: 100 } });
    expect(onClone.foe.statusEffects).toEqual([]);

    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const onProtect = playMove("sparkling-aria", { at, foe: { ...burned, activeDefense } });
    expect(onProtect.foe.statusEffects).toHaveLength(1);
  });

  it("does nothing to Anti-Bruit", () => {
    const { events, foe } = playMove("sparkling-aria", {
      at,
      foe: { ...burned, abilityId: "soundproof" },
    });
    expect(damageTo(events, "foe")).toBe(0);
    expect(foe.statusEffects).toHaveLength(1);
  });

  it("is an added effect: Écran Poudre keeps its burn alone, not beside another target", () => {
    const dusty = { ...burned, abilityId: "shield-dust" };
    expect(playMove("sparkling-aria", { at, foe: dusty }).foe.statusEffects).toHaveLength(1);
    expect(playMove("sparkling-aria", { at, foe: dusty, ally: {} }).foe.statusEffects).toEqual([]);
  });

  it("trades the cure for power with Sans Limite, as forecast", () => {
    const { foe } = playMove("sparkling-aria", {
      at,
      caster: { abilityId: "sheer-force" },
      foe: burned,
    });
    expect(foe.statusEffects).toHaveLength(1);

    const max = (abilityId?: string) =>
      setupMove("sparkling-aria", { caster: { abilityId } }).engine.estimateDamage(
        "caster",
        "sparkling-aria",
        "foe",
      )?.max ?? 0;
    expect(max("sheer-force")).toBeGreaterThan(max() * 1.2);
  });
});
