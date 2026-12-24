import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { CASTER_TILE, damageTo, eventTypes, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;

function hpLeft(caster: Partial<PokemonInstance>, foe: Partial<PokemonInstance> = {}): number {
  return playMove("mind-blown", { at, caster, foe }).caster.currentHp;
}

describe("Caboche-Kaboum (mind-blown)", () => {
  it("strikes everyone around and costs half the max HP, rounded up", () => {
    const { ally, caster, foe } = playMove("mind-blown", {
      at,
      caster: { maxHp: 401, currentHp: 401 },
      ally: {},
    });

    expect(foe.currentHp).toBeLessThan(400);
    expect(ally().currentHp).toBeLessThan(400);
    expect(caster.currentHp).toBe(200);
  });

  it("costs as much when it reaches nobody or stops at Abri", () => {
    expect(hpLeft({}, { position: { x: 5, y: 5 } })).toBe(200);
    expect(hpLeft({}, { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } })).toBe(
      200,
    );
  });

  it("spares Garde Magik, not Tête de Roc", () => {
    expect(hpLeft({ abilityId: "magic-guard" })).toBe(400);
    expect(hpLeft({ abilityId: "rock-head" })).toBe(200);
  });

  it("knocks out a user with half its HP left", () => {
    const { caster, events } = playMove("mind-blown", { at, caster: { currentHp: 200 }, ally: {} });
    expect(caster.currentHp).toBe(0);
    expect(eventTypes(events)).toContain(BattleEventType.PokemonKo);
  });

  it("is stifled by Moiteur, at no cost", () => {
    const { caster, events, foe } = playMove("mind-blown", { at, foe: { abilityId: "damp" } });

    expect(damageTo(events, "foe")).toBe(0);
    expect(foe.currentHp).toBe(400);
    expect(caster.currentHp).toBe(400);
    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
  });

  it("goes off beside Moiteur with Brise Moule, unless a Garde-Talent holds it", () => {
    const caster = { abilityId: "mold-breaker" };
    const damp = { abilityId: "damp" };

    expect(hpLeft(caster, damp)).toBe(200);
    expect(hpLeft(caster, { ...damp, heldItemId: HeldItemId.AbilityShield })).toBe(400);
  });
});
