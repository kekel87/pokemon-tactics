import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { Direction } from "../../enums/direction";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import {
  ALLY_TILE,
  CASTER_TILE,
  endTurnsUntil,
  eventTypes,
  playMove,
  ZERO_STAT_STAGES,
} from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const shielded = { activeDefense: { kind: DefensiveKind.CraftyShield, appliedAtAction: 0 } };
/** The shield bearer, a teammate of the foe right behind it. */
const guard = {
  ...shielded,
  playerId: PlayerId.Player2,
  position: { x: 4, y: 2 },
};

/** First to play, so that nobody else's turn has lowered a shield. */
const quick = { speedStatOverride: 500 };

describe("Vigilance (crafty-shield)", () => {
  it("goes up until its user's next turn", () => {
    const battle = playMove("crafty-shield", { at: CASTER_TILE });
    expect(battle.caster.activeDefense?.kind).toBe(DefensiveKind.CraftyShield);

    endTurnsUntil(battle, "caster");
    expect(battle.caster.activeDefense).toBeNull();
  });

  it("stops an enemy's status move, on its user and on an ally within 2 tiles", () => {
    for (const board of [{ foe: shielded }, { ally: guard }]) {
      const { events, foe } = playMove("growl", { caster: quick, ...board });

      expect(foe.statStages[StatName.Attack]).toBe(0);
      expect(events).toContainEqual({
        type: BattleEventType.DefenseTriggered,
        defenderId: "foe",
        defenseKind: DefensiveKind.CraftyShield,
        blocked: true,
      });
    }
  });

  it("stops what Abri lets through, like Regard Noir", () => {
    expect(playMove("mean-look", { foe: shielded }).foe.volatileStatuses).toEqual([]);
  });

  it("lets attacks through, with their ailments", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { foe } = playMove("ember", { foe: shielded });

    expect(foe.currentHp).toBeLessThan(400);
    expect(foe.statusEffects[0]?.type).toBe(StatusType.Burned);
  });

  it("leaves the back open, and an ally too far away", () => {
    const fromBehind = playMove("growl", { foe: { ...shielded, orientation: Direction.East } });
    expect(fromBehind.foe.statStages[StatName.Attack]).toBe(-1);

    const tooFar = playMove("growl", {
      caster: quick,
      ally: { ...guard, position: { x: 5, y: 4 } },
    });
    expect(tooFar.foe.statStages[StatName.Attack]).toBe(-1);
  });

  it("lets a teammate's help through", () => {
    const { ally } = playMove("heal-pulse", {
      at: ALLY_TILE,
      ally: { ...shielded, currentHp: 100 },
    });

    expect(ally().currentHp).toBeGreaterThan(100);
  });

  it("lets what falls on the whole field through", () => {
    const { events, foe } = playMove("haze", {
      at: CASTER_TILE,
      foe: {
        ...shielded,
        statStages: { ...ZERO_STAT_STAGES, [StatName.Attack]: 2 },
      },
    });

    expect(foe.statStages[StatName.Attack]).toBe(0);
    expect(eventTypes(events)).not.toContain(BattleEventType.DefenseTriggered);
  });

  it("stops a move before Miroir Magik sends it back, as Abri does", () => {
    for (const [kind, isStopped] of [
      [DefensiveKind.CraftyShield, true],
      [DefensiveKind.Protect, true],
      [DefensiveKind.KingsShield, false],
    ] as const) {
      const { caster, events } = playMove("growl", {
        foe: { abilityId: "magic-bounce", activeDefense: { kind, appliedAtAction: 0 } },
      });

      expect(caster.statStages.attack).toBe(isStopped ? 0 : -1);
      expect(eventTypes(events).includes(BattleEventType.DefenseTriggered)).toBe(isStopped);
    }
  });
});
