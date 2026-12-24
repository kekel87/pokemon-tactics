import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import {
  CASTER_TILE,
  endActiveTurn,
  endTurnsUntil,
  FOE_TILE,
  MockPokemon,
  playMove,
  setupMove,
  ZERO_STAT_STAGES,
} from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

const HOME = { x: 5, y: 5 };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const announced = (events: readonly BattleEvent[], abilityId: string) =>
  events.filter(
    (event) => event.type === BattleEventType.AbilityActivated && event.abilityId === abilityId,
  ).length;

describe.each(["emergency-exit", "wimp-out"])("Repli Tactique, Escampette: %s", (abilityId) => {
  const foe = (overrides: Partial<PokemonInstance> = {}): Partial<PokemonInstance> => ({
    abilityId,
    spawnPosition: HOME,
    currentHp: 205,
    ...overrides,
  });

  it("goes home when a hit takes it to half its HP", () => {
    const { events, foe: holder } = playMove("tackle", { foe: foe() });

    expect(holder.position).toEqual(HOME);
    expect(holder.currentHp).toBeLessThanOrEqual(200);
    expect(announced(events, abilityId)).toBe(1);
  });

  it("stays above half, when it was already below, and with nowhere to go", () => {
    for (const overrides of [
      { currentHp: 400 },
      { currentHp: 200 },
      { spawnPosition: undefined },
    ]) {
      const { events, foe: holder } = playMove("tackle", { foe: foe(overrides) });
      expect(holder.position).toEqual(FOE_TILE);
      expect(announced(events, abilityId)).toBe(0);
    }
  });

  it("leaves after the last hit of a multi-hit move", () => {
    const { events, foe: holder } = playMove("bullet-seed", { foe: foe() });
    const lastHit = events.map(({ type }) => type).lastIndexOf(BattleEventType.DamageDealt);
    const departure = events.findIndex(({ type }) => type === BattleEventType.Teleported);

    expect(holder.position).toEqual(HOME);
    expect(departure).toBeGreaterThan(lastHit);
  });

  it("stays when a berry brings it back above half", () => {
    const { foe: holder } = playMove("tackle", {
      foe: foe({ heldItemId: HeldItemId.SitrusBerry }),
    });

    expect(holder.currentHp).toBeGreaterThan(200);
    expect(holder.position).toEqual(FOE_TILE);
  });

  it("goes home once with Bouton Fuite", () => {
    const { events, foe: holder } = playMove("tackle", {
      foe: foe({ heldItemId: HeldItemId.EjectButton }),
    });

    expect(holder.position).toEqual(HOME);
    expect(events.filter(({ type }) => type === BattleEventType.Teleported)).toHaveLength(1);
  });

  it("answers poison too", () => {
    const battle = playMove("splash", {
      foe: foe({ statusEffects: [{ type: StatusType.Poisoned, remainingTurns: null }] }),
      at: CASTER_TILE,
    });
    endTurnsUntil(battle, "foe");
    endActiveTurn(battle.engine);

    expect(battle.foe.position).toEqual(HOME);
  });
});

describe("a step that sends its walker home", () => {
  function step(currentHp: number) {
    const { engine, state } = setupMove("tackle", {
      caster: { abilityId: "emergency-exit", spawnPosition: HOME, currentHp },
    });
    state.entryHazards.push({
      kind: EntryHazardKind.StealthRock,
      tile: { x: 2, y: 3 },
      layers: 1,
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 2, y: 3 }],
    });
    const undo = () =>
      engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    return { undo, caster: () => state.pokemon.get("caster") };
  }

  it("can't be taken back", () => {
    const { undo, caster } = step(205);
    expect(caster()?.position).toEqual(HOME);
    expect(undo().success).toBe(false);
  });

  it("leaves nothing behind when it did not go that far", () => {
    const { undo, caster } = step(400);
    expect(undo().success).toBe(true);
    expect(caster()).toMatchObject({ position: CASTER_TILE, currentHp: 400 });
    expect(caster()?.arrival).toBeUndefined();
  });
});

/** The caster roars the foe home, where a hurt teammate of the foe stands two tiles away. */
function roarHome(foe: Partial<PokemonInstance>, teammate: Partial<PokemonInstance> = {}) {
  const home = { x: 5, y: 2 };
  const battle = setupMove("roar", {
    foe: { spawnPosition: home, ...foe },
    ally: { playerId: PlayerId.Player2, position: { x: 5, y: 4 }, ...teammate },
  });
  const roar = () => {
    const result = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "roar",
      targetPosition: FOE_TILE,
    });
    expect(battle.state.pokemon.get("foe")?.position).toEqual(home);
    return result.events;
  };
  const mon = (id: string): PokemonInstance => {
    const found = battle.state.pokemon.get(id);
    if (!found) {
      throw new Error(id);
    }
    return found;
  };
  return { ...battle, roar, mon };
}

describe("Aux Petits Soins (hospitality)", () => {
  it("heals a quarter of the HP of the teammates nearby when it comes back", () => {
    const { roar, mon } = roarHome({ abilityId: "hospitality" }, { currentHp: 100 });
    const events = roar();

    expect(mon("ally").currentHp).toBe(200);
    expect(announced(events, "hospitality")).toBe(1);
  });

  it("heals once per return", () => {
    const { engine, roar, mon } = roarHome({ abilityId: "hospitality" }, { currentHp: 100 });
    roar();
    endActiveTurn(engine);
    endActiveTurn(engine);

    expect(mon("ally").currentHp).toBe(200);
  });

  it("leaves a teammate out of reach alone", () => {
    const { roar, mon } = roarHome(
      { abilityId: "hospitality" },
      { currentHp: 100, position: { x: 5, y: 5 } },
    );
    roar();

    expect(mon("ally").currentHp).toBe(100);
  });

  it("works after Demi-Tour", () => {
    const { engine, state } = setupMove("u-turn", {
      caster: { abilityId: "hospitality" },
      ally: { currentHp: 100, position: { x: 1, y: 2 } },
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "u-turn",
      targetPosition: FOE_TILE,
      retreatPosition: { x: 1, y: 1 },
    });

    expect(state.pokemon.get("caster")?.position).toEqual({ x: 1, y: 1 });
    expect(state.pokemon.get("ally")?.currentHp).toBe(200);
  });
});

describe("Breuvage Suspect (curious-medicine)", () => {
  const raised = { statStages: { ...ZERO_STAT_STAGES, attack: 2, speed: -1 } };

  it("clears the stat changes of the teammates nearby when it comes back, not its own", () => {
    const { roar, mon } = roarHome({ abilityId: "curious-medicine", ...raised }, raised);
    const events = roar();

    expect(mon("ally").statStages).toEqual(ZERO_STAT_STAGES);
    expect(mon("foe").statStages).toEqual(raised.statStages);
    expect(announced(events, "curious-medicine")).toBe(1);
  });

  it("says nothing when there is nothing to clear", () => {
    const { roar } = roarHome({ abilityId: "curious-medicine" });
    expect(announced(roar(), "curious-medicine")).toBe(0);
  });

  it("leaves a teammate out of reach alone, and does nothing as the battle starts", () => {
    const { engine, roar, mon } = roarHome(
      { abilityId: "curious-medicine" },
      { ...raised, position: { x: 5, y: 5 } },
    );
    expect(announced(engine.consumeStartupEvents(), "curious-medicine")).toBe(0);
    roar();
    expect(mon("ally").statStages).toEqual(raised.statStages);
  });
});

describe("Collab (costar)", () => {
  it("copies the stat stages and the focus of the teammate nearby", () => {
    const { roar, mon } = roarHome(
      { abilityId: "costar", statStages: { ...MockPokemon.base.statStages, defense: 1 } },
      {
        statStages: { ...MockPokemon.base.statStages, attack: 2, speed: -1 },
        critStageBoost: 2,
      },
    );
    const events = roar();

    expect(mon("foe").statStages).toEqual(mon("ally").statStages);
    expect(mon("foe").critStageBoost).toBe(2);
    expect(announced(events, "costar")).toBe(1);
  });

  it("says nothing with nothing to copy", () => {
    expect(announced(roarHome({ abilityId: "costar" }).roar(), "costar")).toBe(0);
  });
});

describe("Brise-Barrière (screen-cleaner)", () => {
  it("clears the damage screens of both sides, and nothing else", () => {
    const { state, roar } = roarHome({ abilityId: "screen-cleaner" });
    const aura = (kind: AuraKind, casterPokemonId: string) => ({
      kind,
      casterPokemonId,
      remainingRounds: 5,
      postedAtAction: 0,
    });
    state.auras.push(
      aura(AuraKind.Reflect, "caster"),
      aura(AuraKind.LightScreen, "ally"),
      aura(AuraKind.AuroraVeil, "ally"),
      aura(AuraKind.Safeguard, "caster"),
    );
    const events = roar();

    expect(state.auras.map(({ kind }) => kind)).toEqual([AuraKind.Safeguard]);
    expect(announced(events, "screen-cleaner")).toBe(1);
    expect(events.filter(({ type }) => type === BattleEventType.AuraBroken)).toHaveLength(3);
  });
});
