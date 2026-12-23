import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CASTER_TILE, playMove } from "../testing";

const START = { x: 0, y: CASTER_TILE.y };
const at = (x: number) => ({ x, y: START.y });

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Éclair Fou along a row: the caster on its first tile, aiming as far as it can. */
function dash(allyX: number, foeX: number) {
  const { caster, foe, ally } = playMove("wild-charge", {
    caster: { position: START },
    ally: { position: at(allyX) },
    foe: { position: at(foeX) },
    at: at(3),
  });
  return { caster, foe, ally: ally() };
}

it("runs past an ally and stops against the foe", () => {
  const { caster, foe, ally } = dash(1, 3);

  expect(caster.position).toEqual(at(2));
  expect(foe.currentHp).toBeLessThan(foe.maxHp);
  expect(ally.currentHp).toBe(ally.maxHp);
});

it("runs past an ally to the end of its reach", () => {
  expect(dash(1, 5).caster.position).toEqual(at(3));
});

it("never stops on an ally", () => {
  expect(dash(3, 5).caster.position).toEqual(at(2));
});
