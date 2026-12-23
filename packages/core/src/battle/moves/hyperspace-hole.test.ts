import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { damageTo, eventTypes, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const behind = (kind: DefensiveKind) => ({ activeDefense: { kind, appliedAtAction: 0 } });

describe("TrouDimensionnel (hyperspace-hole)", () => {
  it("brings any shield down and strikes", () => {
    for (const kind of [
      DefensiveKind.Protect,
      DefensiveKind.SpikyShield,
      DefensiveKind.KingsShield,
      DefensiveKind.QuickGuard,
      DefensiveKind.WideGuard,
      DefensiveKind.CraftyShield,
    ]) {
      const { events, foe } = playMove("hyperspace-hole", { foe: behind(kind) });

      expect(damageTo(events, "foe")).toBeGreaterThan(0);
      expect(foe.activeDefense).toBeNull();
      expect(events).toContainEqual({
        type: BattleEventType.ShieldBroken,
        attackerId: "caster",
        targetId: "foe",
        defenseKind: kind,
      });
    }
  });

  it("strips the target of its allies' Garde Large, not of their Abri", () => {
    const guard = { playerId: PlayerId.Player2, position: { x: 4, y: 2 } };
    const caster = { speedStatOverride: 500 };

    const wide = playMove("hyperspace-hole", {
      caster,
      ally: { ...guard, ...behind(DefensiveKind.WideGuard) },
    });
    expect(wide.ally().activeDefense).toBeNull();

    const own = playMove("hyperspace-hole", {
      caster,
      ally: { ...guard, ...behind(DefensiveKind.Protect) },
    });
    expect(own.ally().activeDefense?.kind).toBe(DefensiveKind.Protect);
  });

  it("goes through a Clone and leaves Ténacité alone", () => {
    const { foe } = playMove("hyperspace-hole", { foe: { substituteHp: 100 } });
    expect(foe.substituteHp).toBe(100);
    expect(foe.currentHp).toBeLessThan(400);

    const { events } = playMove("hyperspace-hole", { foe: behind(DefensiveKind.Endure) });
    expect(eventTypes(events)).not.toContain(BattleEventType.ShieldBroken);
  });
});
