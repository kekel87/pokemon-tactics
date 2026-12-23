import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, eventTypes, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;
const sitrus = { heldItemId: HeldItemId.SitrusBerry, currentHp: 100 };

describe("Thérémonie (teatime)", () => {
  it("makes its user, the allies and the foes around eat their berry at once", () => {
    const { caster, foe, ally } = playMove("teatime", {
      at,
      caster: sitrus,
      foe: { heldItemId: HeldItemId.LiechiBerry },
      ally: { ...sitrus, position: { x: 2, y: 5 } },
    });

    for (const mon of [caster, ally()]) {
      expect(mon.currentHp).toBeGreaterThan(100);
    }
    expect(foe.statStages[StatName.Attack]).toBe(1);
    for (const mon of [caster, foe, ally()]) {
      expect(mon.heldItemId).toBeUndefined();
      expect(mon.ateBerryThisBattle).toBe(true);
    }
  });

  it("does not reach a mon four tiles away", () => {
    const { ally } = playMove("teatime", {
      at,
      caster: sitrus,
      ally: { ...sitrus, position: { x: 4, y: 4 } },
    });
    expect(ally().heldItemId).toBe(HeldItemId.SitrusBerry);
  });

  it("goes through Abri, a Clone, Tension and Maladresse", () => {
    const { foe } = playMove("teatime", {
      at,
      caster: { abilityId: "unnerve" },
      foe: {
        ...sitrus,
        abilityId: "klutz",
        substituteHp: 100,
        activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 },
      },
    });

    expect(foe.heldItemId).toBeUndefined();
    expect(foe.currentHp).toBeGreaterThan(100);
  });

  it("fails when nobody holds a berry, and leaves the other items alone", () => {
    const { events, foe } = playMove("teatime", { at, foe: { heldItemId: HeldItemId.Leftovers } });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(foe.heldItemId).toBe(HeldItemId.Leftovers);
  });

  it("changes nothing when the AI only wonders what a berry would do", () => {
    const { engine, state } = setupMove("teatime", { caster: sitrus });

    expect(engine.previewOwnBerry("caster")?.hpShare).toBeCloseTo(1 / 4);
    expect(state.pokemon.get("caster")).toMatchObject(sitrus);
    expect(engine.previewOwnBerry("foe")).toBeNull();
  });
});
