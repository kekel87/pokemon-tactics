import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { damageTo, endActiveTurn, eventTypes, playMove, setupMove, volatile } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

const healBlocked = () => volatile(StatusType.HealBlocked, 3);

describe("Anti-Soin (heal-block) and passive healing", () => {
  const foeHeals = (moveId: string, foe: Partial<PokemonInstance>) =>
    playMove(moveId, { foe: { currentHp: 100, ...foe } }).events.some(
      (event) => event.type === BattleEventType.HpRestored && event.pokemonId === "foe",
    );

  it.each([
    ["Absorbe-Eau", "water-gun", { abilityId: "water-absorb" }],
    ["Baie Sitrus", "tackle", { heldItemId: HeldItemId.SitrusBerry }],
    ["Baie Figuy", "tackle", { heldItemId: HeldItemId.FigyBerry }],
    [
      "Baie Enigma",
      "low-kick",
      { heldItemId: HeldItemId.EnigmaBerry, typeOverride: [PokemonType.Normal] },
    ],
  ])("blocks %s", (_label, moveId, foe) => {
    expect(foeHeals(moveId, foe)).toBe(true);
    expect(foeHeals(moveId, { ...foe, ...healBlocked() })).toBe(false);
  });

  it.each([
    ["tackle", HeldItemId.SitrusBerry],
    ["low-kick", HeldItemId.EnigmaBerry],
  ])("after %s, the holder keeps its %s", (moveId, heldItemId) => {
    const { foe } = playMove(moveId, {
      foe: { currentHp: 100, typeOverride: [PokemonType.Normal], heldItemId, ...healBlocked() },
    });

    expect(foe.heldItemId).toBe(heldItemId);
  });

  it.each([
    ["Restes", { heldItemId: HeldItemId.Leftovers }],
    ["Boue Noire", { heldItemId: HeldItemId.BlackSludge, typeOverride: [PokemonType.Poison] }],
    ["Baie Sitrus", { heldItemId: HeldItemId.SitrusBerry }],
    [
      "Soin Poison",
      {
        abilityId: "poison-heal",
        statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }],
      },
    ],
  ])("suspends %s at the end of the turn", (_label, caster) => {
    const hpAfterTurn = (extra: Partial<PokemonInstance> = {}) => {
      const { engine, state } = setupMove("tackle", {
        caster: { currentHp: 100, ...caster, ...extra },
      });
      endActiveTurn(engine);
      return state.pokemon.get("caster")?.currentHp;
    };

    expect(hpAfterTurn()).toBeGreaterThan(100);
    expect(hpAfterTurn(healBlocked())).toBe(100);
  });

  it("still lets Absorbe-Eau shrug off the hit", () => {
    const { foe } = playMove("water-gun", {
      foe: { currentHp: 100, abilityId: "water-absorb", ...healBlocked() },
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

  it.each([
    ["Mitra-Poing", "drain-punch", {}],
    ["Grelot Coque", "tackle", { heldItemId: HeldItemId.ShellBell }],
    ["Orbe Vie", "tackle", { heldItemId: HeldItemId.LifeOrb }],
    ["Impudence", "tackle", { abilityId: "moxie" }],
    ["Martobois", "wood-hammer", {}],
  ])("an attacker it knocks out stays down, once: %s", (_label, moveId, extra) => {
    const { events, caster } = playMove(moveId, {
      caster: { currentHp: 10, ...extra },
      foe: { currentHp: 1, heldItemId: HeldItemId.RockyHelmet },
      ally: {},
    });
    const casterKos = events.filter(
      (event) => event.type === BattleEventType.PokemonKo && event.pokemonId === "caster",
    );

    expect(caster.currentHp).toBe(0);
    expect(casterKos).toHaveLength(1);
    expect(caster.statStages[StatName.Attack]).toBe(0);
  });

  it("an attacker it knocks out has already eaten the berry with Picore", () => {
    const { caster, foe } = playMove("pluck", {
      caster: { currentHp: 10 },
      foe: { abilityId: "rough-skin", heldItemId: HeldItemId.LumBerry },
      ally: {},
    });

    expect(caster.currentHp).toBe(0);
    expect(foe.heldItemId).toBeUndefined();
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

describe("a turn slept through", () => {
  it.each([
    ["Restes", HeldItemId.Leftovers],
    ["Baie Sitrus", HeldItemId.SitrusBerry],
  ])("still ends with %s", (_label, heldItemId) => {
    const { engine, state } = setupMove("tackle", {
      foe: {
        currentHp: 100,
        heldItemId,
        statusEffects: [{ type: StatusType.Asleep, remainingTurns: 3 }],
      },
    });
    endActiveTurn(engine);

    expect(state.pokemon.get("foe")?.currentHp).toBeGreaterThan(100);
  });
});
