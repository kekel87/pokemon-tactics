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

const REFERENCE_POWER = 100;
const ratio = (definitionId: string) =>
  dealt("collision-course", definitionId) /
  ((dealt("cross-chop", definitionId) * 100) / REFERENCE_POWER);

describe("Nitro Crash (collision-course)", () => {
  it("hits a third harder when super effective", () => {
    expect(ratio("snorlax")).toBeCloseTo(4 / 3, 1);
  });

  it("hits as usual otherwise", () => {
    expect(ratio("charmander")).toBeCloseTo(1, 1);
  });

  it("dashes up to three tiles away", () => {
    const { caster, foe } = playMove("collision-course", { foe: { position: { x: 5, y: 2 } } });
    expect(caster.position).toEqual({ x: 4, y: 2 });
    expect(foe.currentHp).toBeLessThan(foe.maxHp);
  });
});
