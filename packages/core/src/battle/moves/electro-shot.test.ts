import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { Weather } from "../../enums/weather";
import {
  CASTER_TILE,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  playMove,
  setupMove,
} from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "electro-shot";

function forecast(options: Parameters<typeof setupMove>[1] = {}) {
  const damage = setupMove(MOVE, options).engine.previewMove("caster", MOVE, "foe")?.damage;
  if (!damage) {
    throw new Error("no forecast");
  }
  return damage;
}

function charge(options: Parameters<typeof playMove>[1] = {}) {
  const battle = playMove(MOVE, { ...options, at: CASTER_TILE });
  endTurnsUntil(battle, "caster");
  return battle;
}

function strike(battle: ReturnType<typeof playMove>): number {
  const before = battle.foe.currentHp;
  battle.engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: MOVE,
    targetPosition: FOE_TILE,
  });
  return before - battle.foe.currentHp;
}

const boostsOf = (battle: ReturnType<typeof playMove>) =>
  battle.events.filter((event) => event.type === BattleEventType.StatChanged).length;

describe("Fulgurayon (electro-shot)", () => {
  it("charges a turn and gains a stage of Attaque Spéciale, then strikes", () => {
    const battle = charge();
    expect(battle.caster.statStages.spAttack).toBe(1);
    expect(battle.foe.currentHp).toBe(400);
    expect(strike(battle)).toBeGreaterThan(0);
    expect(battle.caster.statStages.spAttack).toBe(1);
  });

  it.each([
    ["the rain", { weather: Weather.Rain }],
    ["Herbe Pouvoir", { caster: { heldItemId: HeldItemId.PowerHerb } }],
  ])("strikes at once with %s, its stage gained first and once", (_reason, options) => {
    const battle = playMove(MOVE, options);
    const types = eventTypes(battle.events);
    expect(boostsOf(battle)).toBe(1);
    expect(types.indexOf(BattleEventType.StatChanged)).toBeLessThan(
      types.indexOf(BattleEventType.DamageDealt),
    );
    expect(battle.caster.chargingMove).toBeUndefined();
    const { min, max } = forecast(options);
    const dealt = battle.foe.maxHp - battle.foe.currentHp;
    expect(dealt).toBeGreaterThanOrEqual(min);
    expect(dealt).toBeLessThanOrEqual(max);
  });

  it("keeps Herbe Pouvoir under the rain", () => {
    const { caster } = playMove(MOVE, {
      weather: Weather.Rain,
      caster: { heldItemId: HeldItemId.PowerHerb },
    });
    expect(caster.heldItemId).toBe(HeldItemId.PowerHerb);
  });

  it.each([
    ["under the sun", { weather: Weather.Sun }],
    [
      "under Parapluie Solide",
      { weather: Weather.Rain, caster: { heldItemId: HeldItemId.UtilityUmbrella } },
    ],
    [
      "under a rain Ciel Gris puts out",
      { weather: Weather.Rain, foe: { abilityId: "cloud-nine" } },
    ],
  ])("charges %s", (_reason, options) => {
    expect(charge(options).caster.chargingMove?.moveId).toBe(MOVE);
  });

  it("forecasts the stage it is about to gain, before and after the charge alike", () => {
    const { engine, state } = setupMove(MOVE);
    const before = engine.previewMove("caster", MOVE, "foe")?.damage;
    expect(state.pokemon.get("caster")?.statStages.spAttack).toBe(0);
    const battle = charge();
    expect(battle.engine.previewMove("caster", MOVE, "foe")?.damage).toEqual(before);
    const dealt = strike(battle);
    expect(dealt).toBeGreaterThanOrEqual(before?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(before?.max ?? 0);
  });

  it("gains 30 % from Sans Limite and keeps its stage", () => {
    const options = { weather: Weather.Rain };
    const plain = forecast(options).max;
    const caster = { abilityId: "sheer-force" };
    expect(forecast({ ...options, caster }).max / plain).toBeCloseTo(1.3, 1);
    expect(playMove(MOVE, { ...options, caster }).caster.statStages.spAttack).toBe(1);
  });
});
