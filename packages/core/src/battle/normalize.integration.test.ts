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
