import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { DefensiveKind } from "../enums/defensive-kind";
import { eventTypes, playMove } from "../testing";

const HALVING = ["super-fang", "natures-madness", "ruination"];

describe("pertes fixes (plan 327)", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each([...HALVING, "endeavor"])("%s", (moveId) => {
    it.each([
      DefensiveKind.Protect,
      DefensiveKind.Detect,
      DefensiveKind.SpikyShield,
      DefensiveKind.KingsShield,
      DefensiveKind.BanefulBunker,
      DefensiveKind.QuickGuard,
    ])("s'arrête sur %s", (kind) => {
      const { foe, events } = playMove(moveId, {
        caster: { currentHp: 100 },
        foe: { activeDefense: { kind, appliedAtAction: 0 } },
      });
      expect(foe.currentHp).toBe(400);
      expect(eventTypes(events)).toContain(BattleEventType.DefenseTriggered);
    });

    it("ne fait rien à travers Garde Mystik sans être super efficace", () => {
      const { foe } = playMove(moveId, {
        caster: { currentHp: 100 },
        foe: { abilityId: "wonder-guard" },
      });
      expect(foe.currentHp).toBe(400);
    });
  });

  it.each(["super-fang", "endeavor"])("%s ne fait rien à un Spectre, et le dit", (moveId) => {
    const { foe, events, forecast, engine } = playMove(moveId, {
      caster: { currentHp: 100 },
      foe: { definitionId: "gastly" },
    });
    expect(foe.currentHp).toBe(400);
    expect(forecast?.effectiveness).toBe(0);
    expect(events).toContainEqual({
      type: BattleEventType.DamageDealt,
      targetId: "foe",
      amount: 0,
      effectiveness: 0,
    });
    expect(engine.isMoveWastedOn("caster", moveId, "foe", true)).toBe(true);
  });

  it.each([
    ["natures-madness", "gastly"],
    ["natures-madness", "charizard"],
    ["ruination", "clefable"],
    ["ruination", "machamp"],
  ])("%s prend la moitié des PV de %s : aucun type n'y est immunisé", (moveId, definitionId) => {
    expect(playMove(moveId, { foe: { definitionId } }).foe.currentHp).toBe(200);
  });

  it("Balance, capacité de statut, partage ses PV avec un Spectre", () => {
    const { foe } = playMove("pain-split", {
      caster: { currentHp: 100 },
      foe: { definitionId: "gastly" },
    });
    expect(foe.currentHp).toBe(250);
  });
});
