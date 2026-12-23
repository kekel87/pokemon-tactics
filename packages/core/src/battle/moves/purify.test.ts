import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { StatusType } from "../../enums/status-type";
import {
  ALLY_TILE,
  eventTypes,
  playMove,
  selectableMoves,
  setupMove,
  volatile,
} from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const burned: Partial<PokemonInstance> = {
  statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
};
const hurt = { currentHp: 100 };

describe("Purification (purify)", () => {
  it("cures an ally, then heals its user by half", () => {
    const { ally, caster, events } = playMove("purify", {
      at: ALLY_TILE,
      ally: burned,
      caster: hurt,
    });

    expect(ally().statusEffects).toEqual([]);
    expect(caster.currentHp).toBe(300);
    const types = eventTypes(events);
    expect(types.indexOf(BattleEventType.HpRestored)).toBeGreaterThan(
      types.indexOf(BattleEventType.StatusRemoved),
    );
  });

  it("cures a foe as well", () => {
    const { caster, foe } = playMove("purify", { foe: burned, caster: hurt });
    expect(foe.statusEffects).toEqual([]);
    expect(caster.currentHp).toBe(300);
  });

  it.each<[string, Partial<PokemonInstance>]>([
    ["a healthy target", {}],
    ["a merely confused one", volatile(StatusType.Confused, 3)],
    ["one behind its Clone", { ...burned, substituteHp: 100 }],
  ])("fails on %s, and heals nobody", (_name, ally) => {
    const { caster, events } = playMove("purify", { at: ALLY_TILE, ally, caster: hurt });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(caster.currentHp).toBe(100);
  });

  it("is stopped by Abri", () => {
    const activeDefense = { kind: DefensiveKind.Protect, appliedAtAction: 0 };
    const { caster, foe } = playMove("purify", { foe: { ...burned, activeDefense }, caster: hurt });
    expect(foe.statusEffects).toHaveLength(1);
    expect(caster.currentHp).toBe(100);
  });

  it("comes back from Miroir Magik, which is healed for curing its user", () => {
    const { caster, foe } = playMove("purify", {
      caster: burned,
      foe: { abilityId: "magic-bounce", currentHp: 100 },
    });
    expect(caster.statusEffects).toEqual([]);
    expect(foe.currentHp).toBe(300);
  });

  it("can't be chosen under Anti-Soin", () => {
    const battle = setupMove("purify", { caster: volatile(StatusType.HealBlocked, 3) });
    expect(selectableMoves(battle)).not.toContain("purify");
  });
});
