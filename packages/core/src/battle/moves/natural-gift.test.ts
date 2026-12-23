import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PokemonType } from "../../enums/pokemon-type";
import { damageTo, eventTypes, playMove, selectableMoves, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const steel = { typeOverride: [PokemonType.Steel] };

describe("Don Naturel (natural-gift)", () => {
  it("takes type and power from the berry, forecast included, and spends it", () => {
    const caster = { heldItemId: HeldItemId.OccaBerry };
    const forecast = setupMove("natural-gift", { caster, foe: steel }).engine.estimateDamage(
      "caster",
      "natural-gift",
      "foe",
    );
    const played = playMove("natural-gift", { caster, foe: steel });

    expect(forecast?.effectiveness).toBe(2);
    expect(damageTo(played.events, "foe")).toBeGreaterThanOrEqual(
      forecast?.min ?? Number.POSITIVE_INFINITY,
    );
    expect(damageTo(played.events, "foe")).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(played.caster.heldItemId).toBeUndefined();
    expect(played.caster.consumedItemId).toBe(HeldItemId.OccaBerry);
    expect(played.caster.ateBerryThisBattle).not.toBe(true);
  });

  it("leaves Ruminant nothing to chew again: the berry was not eaten", () => {
    const berry = { heldItemId: HeldItemId.SitrusBerry, abilityId: "cud-chew" };

    expect(playMove("natural-gift", { caster: berry }).caster.chewedBerry).toBeUndefined();
  });

  it("strikes harder with the rarest berries", () => {
    const strongest = (heldItemId: HeldItemId) =>
      setupMove("natural-gift", { caster: { heldItemId } }).engine.estimateDamage(
        "caster",
        "natural-gift",
        "foe",
      )?.max ?? 0;

    // Liechi (Grass, 100) against Rawst (Grass, 80).
    expect(strongest(HeldItemId.LiechiBerry)).toBeGreaterThan(strongest(HeldItemId.RawstBerry));
  });

  it("spends the berry even against Abri", () => {
    const { caster, events, foe } = playMove("natural-gift", {
      caster: { heldItemId: HeldItemId.OccaBerry },
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });

    expect(foe.currentHp).toBe(400);
    expect(caster.heldItemId).toBeUndefined();
    expect(eventTypes(events)).toContain(BattleEventType.HeldItemConsumed);
  });

  it("can't be chosen without a usable berry", () => {
    const chosen = (caster: { heldItemId?: HeldItemId; abilityId?: string }) =>
      selectableMoves(setupMove("natural-gift", { caster })).has("natural-gift");

    expect(chosen({ heldItemId: HeldItemId.OccaBerry })).toBe(true);
    expect(chosen({})).toBe(false);
    expect(chosen({ heldItemId: HeldItemId.Leftovers })).toBe(false);
    expect(chosen({ heldItemId: HeldItemId.OccaBerry, abilityId: "klutz" })).toBe(false);
  });
});
