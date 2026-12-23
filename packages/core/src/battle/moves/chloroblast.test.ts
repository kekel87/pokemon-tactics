import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Herblast (chloroblast)", () => {
  it("costs its user half of its max HP once it has struck", () => {
    const battle = playMove("chloroblast");
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.caster.currentHp).toBe(200);
  });

  it("costs nothing on a miss, nor on an immune target", () => {
    const immune = playMove("chloroblast", { foe: { abilityId: "sap-sipper" } });
    expect(immune.caster.currentHp).toBe(400);
    vi.spyOn(Math, "random").mockReturnValue(0.97);
    expect(playMove("chloroblast").caster.currentHp).toBe(400);
  });

  it("spares Garde Magik and Tête de Roc", () => {
    for (const abilityId of ["magic-guard", "rock-head"]) {
      expect(playMove("chloroblast", { caster: { abilityId } }).caster.currentHp).toBe(400);
    }
  });

  it("is paid once, however many it strikes", () => {
    const { caster } = playMove("chloroblast", {
      caster: { currentHp: 201, typeOverride: [PokemonType.Normal] },
      ally: { position: { x: 4, y: 2 } },
    });
    expect(caster.currentHp).toBe(1);
  });
});
