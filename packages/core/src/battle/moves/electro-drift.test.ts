import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function dealt(moveId: string, definitionId: string): number {
  const options = { foe: { definitionId } };
  const damage = setupMove(moveId, options).engine.previewMove("caster", moveId, "foe")?.damage;
  const { foe } = playMove(moveId, options);
  const taken = foe.maxHp - foe.currentHp;
  expect(taken).toBeGreaterThanOrEqual(damage?.min ?? Number.POSITIVE_INFINITY);
  expect(taken).toBeLessThanOrEqual(damage?.max ?? 0);
  return taken;
}

const REFERENCE_POWER = 90;
const ratio = (definitionId: string) =>
  dealt("electro-drift", definitionId) /
  ((dealt("thunderbolt", definitionId) * 100) / REFERENCE_POWER);

describe("Turbo Volt (electro-drift)", () => {
  it("hits a third harder when super effective", () => {
    expect(ratio("squirtle")).toBeCloseTo(4 / 3, 1);
  });

  it("hits as usual otherwise", () => {
    expect(ratio("charmander")).toBeCloseTo(1, 1);
  });

  it("dashes up to three tiles away", () => {
    const { caster, foe } = playMove("electro-drift", { foe: { position: { x: 5, y: 2 } } });
    expect(caster.position).toEqual({ x: 4, y: 2 });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
  });
});
