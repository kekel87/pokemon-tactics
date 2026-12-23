import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";
import { createPrng } from "../../utils/prng";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Griffes Funestes (dire-claw)", () => {
  it("poisons, paralyzes or puts to sleep about three times out of ten", () => {
    const random = createPrng(1);
    vi.spyOn(Math, "random").mockImplementation(random);
    const caught = Array.from({ length: 300 }, () => playMove("dire-claw").foe).flatMap((foe) => {
      expect(foe.currentHp).toBeLessThan(400);
      return foe.statusEffects.map(({ type }) => type);
    });

    expect(new Set(caught)).toEqual(
      new Set([StatusType.Poisoned, StatusType.Paralyzed, StatusType.Asleep]),
    );
    expect(caught.length / 300).toBeGreaterThan(0.24);
    expect(caught.length / 300).toBeLessThan(0.36);
  });

  it("is a blade: Incisif strengthens it", () => {
    const damage = (abilityId?: string) =>
      400 - playMove("dire-claw", { caster: { abilityId } }).foe.currentHp;

    expect(damage("sharpness")).toBeGreaterThan(damage());
  });
});
