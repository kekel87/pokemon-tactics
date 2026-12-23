import { describe, expect, it } from "vitest";
import { FieldGlobalKind } from "../../enums/field-global-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { playMove, setupMove } from "../../testing";
import { postFieldGlobalZone } from "../field-global-system";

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

  it("is judged on the tile the holder stands on", () => {
    const { engine, state } = setupMove("aerial-ace", {
      caster: { heldItemId: HeldItemId.LifeOrb },
    });
    const caster = state.pokemon.get("caster");
    if (!caster) {
      throw new Error("no caster");
    }
    postFieldGlobalZone(state, caster, FieldGlobalKind.MagicRoom);

    expect(engine.suffersLifeOrb(caster)).toBe(false);
    expect(engine.suffersLifeOrb({ ...caster, position: { x: 11, y: 11 } })).toBe(true);
  });
});
