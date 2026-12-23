import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { Direction } from "../../enums/direction";
import { HeldItemId } from "../../enums/held-item-id";
import { PokemonType } from "../../enums/pokemon-type";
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
  activeDefense: { kind: DefensiveKind.BanefulBunker, appliedAtAction: 0 },
};

/** The status an attacker comes away with. */
function statusAfter(
  moveId: string,
  caster: Partial<PokemonInstance> = {},
  foe: Partial<PokemonInstance> = {},
) {
  return playMove(moveId, { caster, foe: { ...shielded, ...foe } }).caster.statusEffects.map(
    ({ type }) => type,
  );
}

describe("Blockhaus (baneful-bunker)", () => {
  it("goes up around its user", () => {
    const { caster } = playMove("baneful-bunker", { at: CASTER_TILE });
    expect(caster.activeDefense?.kind).toBe(DefensiveKind.BanefulBunker);
  });

  it("stops an attack and poisons whoever touches it, once a move", () => {
    for (const moveId of ["tackle", "fury-swipes", "super-fang"]) {
      const { caster, foe } = playMove(moveId, { foe: shielded });
      expect(foe.currentHp).toBe(400);
      expect(caster.currentHp).toBe(400);
      expect(caster.statusEffects).toEqual([{ type: StatusType.Poisoned, remainingTurns: null }]);
    }
    expect(statusAfter("thunderbolt")).toEqual([]);
  });

  it("stops status moves", () => {
    const { caster, foe } = playMove("thunder-wave", { foe: shielded });
    expect(foe.statusEffects).toEqual([]);
    expect(caster.statusEffects).toEqual([]);
  });

  it("leaves the back open", () => {
    const { caster, foe } = playMove("tackle", {
      foe: { ...shielded, orientation: Direction.East },
    });
    expect(foe.currentHp).toBeLessThan(400);
    expect(caster.statusEffects).toEqual([]);
  });

  it("poisons nobody who wears Pare-Effet, is immune or already ill, Clone or not", () => {
    expect(statusAfter("tackle", { heldItemId: HeldItemId.ProtectivePads })).toEqual([]);
    expect(statusAfter("tackle", { typeOverride: [PokemonType.Steel] })).toEqual([]);
    expect(statusAfter("tackle", { abilityId: "immunity" })).toEqual([]);
    expect(
      statusAfter("tackle", { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] }),
    ).toEqual([StatusType.Burned]);
    expect(statusAfter("tackle", { substituteHp: 100 })).toEqual([StatusType.Poisoned]);
  });

  it("poisons a Steel type when its holder has Corrosion", () => {
    expect(
      statusAfter("tackle", { typeOverride: [PokemonType.Steel] }, { abilityId: "corrosion" }),
    ).toEqual([StatusType.Poisoned]);
  });
});
