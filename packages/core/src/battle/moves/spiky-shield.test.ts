import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Pico-Défense (spiky-shield)", () => {
  const shielded = {
    activeDefense: { kind: DefensiveKind.SpikyShield, appliedAtAction: 0 },
  };

  it("blocks and hurts a contact attacker once, even on several hits", () => {
    for (const moveId of ["tackle", "fury-swipes"]) {
      const { caster, foe } = playMove(moveId, { foe: shielded });
      expect(foe.currentHp).toBe(400);
      expect(caster.currentHp).toBe(350);
    }
  });

  it("spares a ranged attacker", () => {
    const { caster, foe } = playMove("thunderbolt", { foe: shielded });

    expect(foe.currentHp).toBe(400);
    expect(caster.currentHp).toBe(400);
  });

  it("goes up around its user", () => {
    const { caster } = playMove("spiky-shield", { at: CASTER_TILE });

    expect(caster.activeDefense?.kind).toBe(DefensiveKind.SpikyShield);
  });
});
