import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Torrent de Coups (surging-strikes)", () => {
  it("lands three hits, all critical, as foreseen", () => {
    const battle = playMove("surging-strikes");
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    const { events } = battle;
    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.MultiHitComplete, totalHits: 3 }),
    );
    expect(events.filter(({ type }) => type === BattleEventType.CriticalHit)).toHaveLength(3);
  });

  it("is a punch that touches", () => {
    const { caster } = playMove("surging-strikes", { foe: { abilityId: "rough-skin" } });
    expect(caster.currentHp).toBe(400 - 3 * 50);
  });
});
