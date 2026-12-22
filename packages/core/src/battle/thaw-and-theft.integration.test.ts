import { afterEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { StatusType } from "../enums/status-type";
import { playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

afterEach(() => {
  vi.restoreAllMocks();
});

const isFrozen = (pokemon: PokemonInstance) =>
  pokemon.statusEffects.some((status) => status.type === StatusType.Frozen);

describe("thawing the target", () => {
  const frozen = () => ({ statusEffects: [{ type: StatusType.Frozen, remainingTurns: null }] });

  it("frees a frozen target wounded by a Fire attack, without burning it", () => {
    // 0 makes every chance succeed: the burn is tried, and fails on a target still frozen.
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { foe, events } = playMove("ember", { foe: frozen() });

    expect(foe.statusEffects).toEqual([]);
    expect(events).toContainEqual({
      type: BattleEventType.StatusRemoved,
      targetId: "foe",
      status: StatusType.Frozen,
    });
  });

  it("frees it with Ébullition, not with another Water attack", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    expect(isFrozen(playMove("scald", { foe: frozen() }).foe)).toBe(false);
    expect(isFrozen(playMove("water-gun", { foe: frozen() }).foe)).toBe(true);
  });

  it("leaves it frozen behind a Clone", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { foe } = playMove("ember", { foe: { ...frozen(), substituteHp: 500 } });
    expect(isFrozen(foe)).toBe(true);
  });
});

describe("Picore, before the target reacts", () => {
  it("eats Baie Jaboca without suffering its retaliation", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster, foe } = playMove("pluck", { foe: { heldItemId: HeldItemId.JabocaBerry } });

    expect(caster.currentHp).toBe(caster.maxHp);
    expect(foe.heldItemId).toBeUndefined();
  });

  it("eats it even when the hit knocks the target out", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster, foe } = playMove("pluck", {
      foe: { currentHp: 1, heldItemId: HeldItemId.JabocaBerry },
    });

    expect(foe.currentHp).toBe(0);
    expect(caster.currentHp).toBe(caster.maxHp);
    expect(caster.ateBerryThisBattle).toBe(true);
  });

  it("cannot steal the resist berry its holder has just eaten", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster, foe } = playMove("pluck", {
      foe: { definitionId: "bulbasaur", heldItemId: HeldItemId.CobaBerry },
    });

    expect(foe.consumedItemId).toBe(HeldItemId.CobaBerry);
    expect(caster.ateBerryThisBattle).not.toBe(true);
  });

  it("eats the Baie Sitrus the hit would have triggered", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { caster, foe, events } = playMove("pluck", {
      caster: { currentHp: 100 },
      foe: { maxHp: 400, currentHp: 210, heldItemId: HeldItemId.SitrusBerry },
    });

    expect(caster.currentHp).toBeGreaterThan(100);
    expect(foe.currentHp).toBeLessThan(210);
    expect(events.filter((event) => event.type === BattleEventType.BerryEaten)).toHaveLength(1);
  });
});

describe("Joli Sourire against Herbe Mentale", () => {
  const charmer = { abilityId: "cute-charm", gender: PokemonGender.Female };

  it("lets the infatuated attacker use its herb", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { caster } = playMove("tackle", {
      caster: { gender: PokemonGender.Male, heldItemId: HeldItemId.MentalHerb },
      foe: charmer,
    });

    expect(caster.volatileStatuses).toEqual([]);
    expect(caster.heldItemId).toBeUndefined();
  });

  it("lets the charmer use its own when Nœud Destin sends the attraction back", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { caster, foe } = playMove("tackle", {
      caster: { gender: PokemonGender.Male, heldItemId: HeldItemId.DestinyKnot },
      foe: { ...charmer, heldItemId: HeldItemId.MentalHerb },
    });

    expect(caster.volatileStatuses.map((status) => status.type)).toEqual([StatusType.Infatuated]);
    expect(foe.volatileStatuses).toEqual([]);
  });
});
