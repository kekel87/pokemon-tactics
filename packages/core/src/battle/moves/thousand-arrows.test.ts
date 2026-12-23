import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { HeldItemId } from "../../enums/held-item-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { damageTo, eventTypes, FOE_TILE, playMove, setupMove, volatile } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { SemiInvulnerableState } from "../../types/semi-invulnerable-state";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const effectivenessOn = (typeOverride: PokemonType[], more: Partial<PokemonInstance> = {}) =>
  setupMove("thousand-arrows", { foe: { typeOverride, ...more } }).engine.estimateDamage(
    "caster",
    "thousand-arrows",
    "foe",
  )?.effectiveness;

describe("Myria-Flèches (thousand-arrows)", () => {
  it("is neutral on a Flying type in the air, then follows the chart once it is down", () => {
    const flier = [PokemonType.Fire, PokemonType.Flying];

    expect(effectivenessOn(flier)).toBe(1);
    expect(effectivenessOn(flier, { smackedDown: true })).toBe(2);
    expect(effectivenessOn([PokemonType.Fire])).toBe(2);
  });

  it.each<[string, Partial<PokemonInstance>]>([
    ["a Flying type", { typeOverride: [PokemonType.Flying] }],
    ["Lévitation", { abilityId: "levitate" }],
    ["Vol Magnétik", { magnetRiseTurns: 3 }],
    ["Lévikinésie", volatile(StatusType.Telekinesis, 3)],
  ])("wounds as forecast and brings down %s", (_name, foe) => {
    const { engine } = setupMove("thousand-arrows", { foe });
    const forecast = engine.estimateDamage("caster", "thousand-arrows", "foe");
    const played = playMove("thousand-arrows", { foe });
    const damage = damageTo(played.events, "foe");

    expect(forecast?.min).toBeGreaterThan(0);
    expect(damage).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(damage).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(played.foe.smackedDown).toBe(true);
    expect(eventTypes(played.events)).toContain(BattleEventType.SmackedDown);
  });

  it("pops a Ballon: its holder is on the ground at once", () => {
    const { events, foe } = playMove("thousand-arrows", {
      foe: { heldItemId: HeldItemId.AirBalloon },
    });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.heldItemId).toBeUndefined();
  });

  it("catches a foe in the middle of Vol and breaks it off", () => {
    const { events, foe } = playMove("thousand-arrows", {
      foe: {
        semiInvulnerableState: SemiInvulnerableState.Flying,
        chargingMove: { moveId: "fly" },
        lockedMoveId: "fly",
      },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.chargingMove).toBeUndefined();
  });

  it("changes nothing for a foe on the ground or behind its Clone", () => {
    for (const foe of [{}, { abilityId: "levitate", substituteHp: 400 }]) {
      const played = playMove("thousand-arrows", { foe });
      expect(played.foe.smackedDown).toBeUndefined();
      expect(eventTypes(played.events)).not.toContain(BattleEventType.SmackedDown);
    }
  });

  it("is still absorbed by Absorbe-Terre", () => {
    const { events } = playMove("thousand-arrows", {
      at: FOE_TILE,
      foe: { abilityId: "earth-eater" },
    });
    expect(damageTo(events, "foe")).toBe(0);
  });
});
