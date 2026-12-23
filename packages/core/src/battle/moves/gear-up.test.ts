import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Engrenage (gear-up)", () => {
  it("raises the Attack and Sp. Atk of the allies around that have Plus or Minus", () => {
    const { caster, ally } = playMove("gear-up", {
      at: CASTER_TILE,
      caster: { abilityId: "minus" },
      ally: { abilityId: "plus" },
    });

    for (const mon of [caster, ally()]) {
      expect(mon.statStages[StatName.Attack]).toBe(1);
      expect(mon.statStages[StatName.SpAttack]).toBe(1);
    }
  });

  it("leaves out the others: another ability, a foe, an ally too far away", () => {
    const { caster, ally, foe } = playMove("gear-up", {
      at: CASTER_TILE,
      caster: { abilityId: "pressure" },
      ally: { abilityId: "plus", position: { x: 2, y: 5 } },
      foe: { abilityId: "plus" },
    });

    for (const mon of [caster, ally(), foe]) {
      expect(mon.statStages[StatName.Attack]).toBe(0);
    }
  });
});
