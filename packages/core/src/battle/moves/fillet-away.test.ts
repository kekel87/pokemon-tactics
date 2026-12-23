import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, eventTypes, playMove, volatile, ZERO_STAT_STAGES } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;
const THREE = [StatName.Attack, StatName.SpAttack, StatName.Speed] as const;

function all(stage: number) {
  return Object.fromEntries(THREE.map((stat) => [stat, stage]));
}

describe("Décharnement (fillet-away)", () => {
  it("pays half its HP, then raises Attack, Sp. Atk and Speed by two", () => {
    const { caster, events } = playMove("fillet-away", { at });

    expect(caster.currentHp).toBe(200);
    expect(caster.statStages).toEqual({ ...ZERO_STAT_STAGES, ...all(2) });
    expect(eventTypes(events).slice(1, 3)).toEqual([
      BattleEventType.BellyDrumUsed,
      BattleEventType.StatChanged,
    ]);
  });

  it.each([
    ["at half its HP", { currentHp: 200 }],
    ["with one HP in all", { currentHp: 1, maxHp: 1 }],
    ["with the three stats at their peak", { statStages: { ...ZERO_STAT_STAGES, ...all(6) } }],
  ])("fails, for free, %s", (_case, caster: Partial<PokemonInstance>) => {
    const { caster: after, events } = playMove("fillet-away", { at, caster });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(after.currentHp).toBe(caster.currentHp ?? 400);
  });

  it("works just above half its HP, and while one stat can rise", () => {
    expect(playMove("fillet-away", { at, caster: { currentHp: 201 } }).caster.currentHp).toBe(1);
    const statStages = { ...ZERO_STAT_STAGES, ...all(6), [StatName.Speed]: 5 };
    const { caster } = playMove("fillet-away", { at, caster: { statStages } });
    expect(caster.statStages[StatName.Speed]).toBe(6);
    expect(caster.currentHp).toBe(200);
  });

  it("lowers them with Contestation", () => {
    const { caster } = playMove("fillet-away", { at, caster: { abilityId: "contrary" } });
    expect(caster.statStages).toMatchObject(all(-2));
  });

  it("is stolen, cost and all, by Saisie", () => {
    const { caster, foe } = playMove("fillet-away", { at, foe: volatile(StatusType.Snatching) });
    expect(caster.currentHp).toBe(400);
    expect(foe.currentHp).toBe(200);
    expect(foe.statStages).toMatchObject(all(2));
  });
});
