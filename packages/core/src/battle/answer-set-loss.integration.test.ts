import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import { eventTypes, playMove, volatile } from "../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const FULL = { currentHp: 400, maxHp: 400 };
const CASTER = { currentHp: 160, maxHp: 160 };

describe("the moves that write HP themselves set off what any hit does", () => {
  it.each(["super-fang", "endeavor"])("%s hurts its user on Casque Brut", (moveId) => {
    const { caster } = playMove(moveId, {
      caster: CASTER,
      foe: { ...FULL, heldItemId: HeldItemId.RockyHelmet },
    });
    expect(caster.currentHp).toBeLessThan(160);
  });

  it.each(["super-fang", "endeavor"])("%s paralyses its user on Statik", (moveId) => {
    const { caster } = playMove(moveId, { caster: CASTER, foe: { ...FULL, abilityId: "static" } });
    expect(caster.statusEffects.map(({ type }) => type)).toEqual([StatusType.Paralyzed]);
  });

  it.each(["natures-madness", "ruination"])("%s touches nobody", (moveId) => {
    const { caster } = playMove(moveId, {
      caster: CASTER,
      foe: { ...FULL, heldItemId: HeldItemId.RockyHelmet },
    });
    expect(caster.currentHp).toBe(160);
  });

  it.each(["super-fang", "natures-madness", "ruination", "endeavor", "final-gambit"])(
    "%s lets the target eat its Baie Sitrus at once",
    (moveId) => {
      const { foe } = playMove(moveId, {
        caster: CASTER,
        foe: { currentHp: 210, maxHp: 400, heldItemId: HeldItemId.SitrusBerry },
      });
      expect(foe.heldItemId).toBeUndefined();
    },
  );

  it("leaves Baie Zalis alone: no formula to soften", () => {
    const { foe } = playMove("super-fang", {
      caster: CASTER,
      foe: { ...FULL, heldItemId: HeldItemId.ChilanBerry },
    });
    expect(foe.heldItemId).toBe(HeldItemId.ChilanBerry);
  });

  it("raises the Attack of a foe under Frénésie", () => {
    const { foe } = playMove("super-fang", {
      caster: CASTER,
      foe: { ...FULL, ...volatile(StatusType.Raging) },
    });
    expect(foe.statStages.attack).toBe(1);
  });

  it("tells a K.O. once when a shell breaks on the last HP", () => {
    const { events } = playMove("super-fang", {
      caster: CASTER,
      foe: { currentHp: 1, maxHp: 400, abilityId: "disguise" },
    });
    const knockOuts = eventTypes(events).filter((type) => type === BattleEventType.PokemonKo);
    expect(knockOuts).toHaveLength(1);
  });
});
