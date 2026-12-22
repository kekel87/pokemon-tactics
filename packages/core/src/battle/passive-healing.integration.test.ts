import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import { damageTo, eventTypes, playMove, setupMove, volatile } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

const healBlocked = volatile(StatusType.HealBlocked);

describe("Anti-Soin (heal-block) and passive healing", () => {
  const foeHeals = (moveId: string, foe: Partial<PokemonInstance>) =>
    playMove(moveId, { foe: { currentHp: 100, ...foe } }).events.some(
      (event) => event.type === BattleEventType.HpRestored && event.pokemonId === "foe",
    );

  it.each([
    ["Absorbe-Eau", "water-gun", { abilityId: "water-absorb" }],
    ["Baie Sitrus", "tackle", { heldItemId: HeldItemId.SitrusBerry }],
  ])("blocks %s", (_label, moveId, foe) => {
    expect(foeHeals(moveId, foe)).toBe(true);
    expect(foeHeals(moveId, { ...foe, ...healBlocked })).toBe(false);
  });

  it("leaves the Baie Sitrus in its holder's hands", () => {
    const { foe } = playMove("tackle", {
      foe: { currentHp: 100, heldItemId: HeldItemId.SitrusBerry, ...healBlocked },
    });

    expect(foe.heldItemId).toBe(HeldItemId.SitrusBerry);
  });

  it("still lets Absorbe-Eau shrug off the hit", () => {
    const { foe } = playMove("water-gun", {
      foe: { currentHp: 100, abilityId: "water-absorb", ...healBlocked },
    });

    expect(foe.currentHp).toBe(100);
  });
});

describe("retaliation items on the hit that knocks their holder out", () => {
  it.each([
    ["Casque Brut", "tackle", HeldItemId.RockyHelmet],
    ["Baie Jaboca", "tackle", HeldItemId.JabocaBerry],
    ["Baie Pommo", "water-gun", HeldItemId.RowapBerry],
  ])("%s still hurts the attacker", (_label, moveId, heldItemId) => {
    const { events } = playMove(moveId, { foe: { currentHp: 1, heldItemId } });

    expect(damageTo(events, "caster")).toBeGreaterThan(0);
    expect(eventTypes(events).filter((type) => type === BattleEventType.PokemonKo)).toHaveLength(1);
  });

  it("a Baie Sitrus doesn't bring its holder back", () => {
    const { foe } = playMove("tackle", {
      foe: { currentHp: 1, heldItemId: HeldItemId.SitrusBerry },
    });

    expect(foe.currentHp).toBe(0);
  });
});

describe("Brise Moule (mold-breaker) and weight", () => {
  it.each(["light-metal", "heavy-metal"])("ignores %s", (abilityId) => {
    const power = (casterAbility: string, foeAbility?: string) =>
      setupMove("grass-knot", {
        caster: { abilityId: casterAbility },
        foe: { abilityId: foeAbility, weight: 50 },
      }).engine.estimateDamage("caster", "grass-knot", "foe")?.max;

    expect(power("torrent", abilityId)).not.toBe(power("torrent"));
    expect(power("mold-breaker", abilityId)).toBe(power("mold-breaker"));
  });
});
