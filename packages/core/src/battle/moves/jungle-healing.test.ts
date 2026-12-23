import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Selve Salvatrice (jungle-healing)", () => {
  const hurt: Partial<PokemonInstance> = {
    currentHp: 100,
    statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }],
  };

  it("gives a quarter of their HP and their health back to its user and the allies around", () => {
    const { caster, ally, foe } = playMove("jungle-healing", {
      at: CASTER_TILE,
      caster: hurt,
      ally: hurt,
      foe: hurt,
    });

    for (const mon of [caster, ally()]) {
      expect(mon.currentHp).toBe(200);
      expect(mon.statusEffects).toEqual([]);
    }
    expect(foe.currentHp).toBe(100);
    expect(foe.statusEffects).toHaveLength(1);
  });

  it("does not reach an ally three tiles away", () => {
    const { ally } = playMove("jungle-healing", {
      at: CASTER_TILE,
      ally: { ...hurt, position: { x: 2, y: 5 } },
    });

    expect(ally().currentHp).toBe(100);
  });
});
