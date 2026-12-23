import { describe, expect, it } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { playMove } from "../../testing";

describe("life-orb", () => {
  it("takes a tenth of its holder's HP after an attack", () => {
    const { caster } = playMove("aerial-ace", { caster: { heldItemId: HeldItemId.LifeOrb } });

    expect(caster.currentHp).toBe(caster.maxHp - Math.floor(caster.maxHp / 10));
  });

  it("takes nothing from a Garde Magik holder", () => {
    const { caster } = playMove("aerial-ace", {
      caster: { heldItemId: HeldItemId.LifeOrb, abilityId: "magic-guard" },
    });

    expect(caster.currentHp).toBe(caster.maxHp);
  });
});
