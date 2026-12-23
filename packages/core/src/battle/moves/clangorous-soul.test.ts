import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, eventTypes, playMove, ZERO_STAT_STAGES } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;
const FIVE = [
  StatName.Attack,
  StatName.Defense,
  StatName.SpAttack,
  StatName.SpDefense,
  StatName.Speed,
] as const;

function all(stage: number) {
  return Object.fromEntries(FIVE.map((stat) => [stat, stage]));
}

describe("Dracacophonie (clangorous-soul)", () => {
  it("pays a third of its HP, then raises five stats", () => {
    const { caster, events } = playMove("clangorous-soul", { at });

    expect(caster.currentHp).toBe(268);
    expect(caster.statStages).toMatchObject(all(1));
    expect(eventTypes(events).slice(1, 3)).toEqual([
      BattleEventType.BellyDrumUsed,
      BattleEventType.StatChanged,
    ]);
  });

  it("fails, for free, without the HP or with every stat at its peak", () => {
    for (const caster of [{ currentHp: 132 }, { statStages: { ...ZERO_STAT_STAGES, ...all(6) } }]) {
      const { caster: after, events } = playMove("clangorous-soul", { at, caster });
      expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
      expect(after.currentHp).toBe(caster.currentHp ?? 400);
    }
  });

  it("still works while one stat can rise", () => {
    const { caster } = playMove("clangorous-soul", {
      at,
      caster: { statStages: { ...ZERO_STAT_STAGES, ...all(6), speed: 0 } },
    });
    expect(caster.statStages.speed).toBe(1);
    expect(caster.currentHp).toBe(268);
  });

  it("lowers them with Contestation", () => {
    const { caster } = playMove("clangorous-soul", { at, caster: { abilityId: "contrary" } });
    expect(caster.statStages).toMatchObject(all(-1));
  });
});
