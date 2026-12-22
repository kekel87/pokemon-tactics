import { describe, expect, it } from "vitest";
import { setupMove } from "../testing";

describe("Normalise on moves whose power varies", () => {
  it("raises Nœud Herbe like any other move", () => {
    const power = (abilityId?: string) =>
      setupMove("grass-knot", { caster: { abilityId } }).engine.previewMove(
        "caster",
        "grass-knot",
        "foe",
      )?.damage?.resolvedPower ?? 0;

    expect(power("normalize")).toBe(Math.floor(power() * 1.2));
  });

  it("raises every hit of Triple Axel", () => {
    const damage = (abilityId?: string) =>
      setupMove("triple-axel", {
        caster: { abilityId },
        foe: { maxHp: 2000, currentHp: 2000 },
      }).engine.previewMove("caster", "triple-axel", "foe")?.damage?.max ?? 0;

    expect(damage("normalize") / damage()).toBeCloseTo(1.2, 1);
  });

  it("tells the attack menu why the power changed", () => {
    const context = (moveId: string) =>
      setupMove(moveId, { caster: { abilityId: "normalize" } }).engine.previewCasterMoveContext(
        "caster",
        moveId,
      );

    expect(context("ember")?.resolvedMove).toMatchObject({ type: "normal", power: 48 });
    expect(context("ember")?.causes).toContainEqual({ kind: "ability", abilityId: "normalize" });
    expect(context("weather-ball")?.causes).toEqual([]);
  });
});
