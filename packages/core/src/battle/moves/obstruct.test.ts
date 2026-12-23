import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { Direction } from "../../enums/direction";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const shielded: Partial<PokemonInstance> = {
  activeDefense: { kind: DefensiveKind.Obstruct, appliedAtAction: 0 },
};

function defenseAfter(moveId: string, caster: Partial<PokemonInstance> = {}): number {
  return playMove(moveId, { caster, foe: shielded }).caster.statStages[StatName.Defense];
}

describe("Blocage (obstruct)", () => {
  it("goes up around its user", () => {
    const { caster } = playMove("obstruct", { at: CASTER_TILE });

    expect(caster.activeDefense?.kind).toBe(DefensiveKind.Obstruct);
  });

  it("stops an attack and lowers the Defense of whoever touches it, once a move", () => {
    for (const moveId of ["tackle", "fury-swipes", "super-fang"]) {
      const { caster, foe } = playMove(moveId, { foe: shielded });

      expect(foe.currentHp).toBe(400);
      expect(caster.statStages[StatName.Defense]).toBe(-2);
      expect(caster.currentHp).toBe(400);
    }
    expect(defenseAfter("thunderbolt")).toBe(0);
  });

  it("lets status moves through", () => {
    const { foe } = playMove("thunder-wave", { foe: shielded });

    expect(foe.statusEffects[0]?.type).toBe(StatusType.Paralyzed);
  });

  it("leaves the back open", () => {
    const { caster, foe } = playMove("tackle", {
      foe: { ...shielded, orientation: Direction.East },
    });

    expect(foe.currentHp).toBeLessThan(400);
    expect(caster.statStages[StatName.Defense]).toBe(0);
  });

  it("costs nothing to Pare-Effet, Longue Portée and Corps Sain, but Garde Magik pays", () => {
    expect(defenseAfter("tackle", { heldItemId: "protective-pads" })).toBe(0);
    expect(defenseAfter("tackle", { abilityId: "long-reach" })).toBe(0);
    expect(defenseAfter("tackle", { abilityId: "clear-body" })).toBe(0);
    expect(defenseAfter("tackle", { abilityId: "magic-guard" })).toBe(-2);
  });

  it("stirs Acharné, and Herbe Blanche undoes it", () => {
    const { caster } = playMove("tackle", { caster: { abilityId: "defiant" }, foe: shielded });
    expect(caster.statStages[StatName.Attack]).toBe(2);
    expect(defenseAfter("tackle", { heldItemId: "white-herb" })).toBe(0);
  });
});
