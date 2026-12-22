import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import { MockBattle, MockMove, MockPokemon } from "../testing";
import { drainFromHit } from "./drain-from-hit";
import type { EffectContext, TypeChart } from "./effect-handler-registry";

const { abilityRegistry } = loadData();

function drain(
  damageDealt: number,
  currentHp: number,
  maxHp: number,
  { targetAbilityId, fraction = 0.5 }: { targetAbilityId?: string; fraction?: number } = {},
) {
  const attacker = MockPokemon.fresh(MockBattle.player1Fast);
  attacker.maxHp = maxHp;
  attacker.currentHp = currentHp;

  const target = MockPokemon.fresh(MockBattle.player2Slow, { abilityId: targetAbilityId });
  const state = MockBattle.stateFrom([attacker, target]);
  const move = MockMove.fresh(MockMove.physical, {
    effects: [{ kind: EffectKind.Damage }, { kind: EffectKind.Drain, fraction }],
  });
  const context = {
    attacker,
    targets: [target],
    move,
    effect: { kind: EffectKind.Damage },
    state,
    typeChart: {} as TypeChart,
    attackerTypes: [],
    targetTypesMap: new Map(),
    abilityRegistry,
  } as unknown as EffectContext;
  return { attacker, events: drainFromHit(context, target, damageDealt) };
}

describe("drainFromHit", () => {
  it("heals attacker for fraction of last damage dealt", () => {
    const { attacker, events } = drain(80, 50, 200);

    expect(attacker.currentHp).toBe(90);
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      type: BattleEventType.HpRestored,
      pokemonId: attacker.id,
      amount: 40,
    });
  });

  it("caps healing at maxHp", () => {
    const { attacker, events } = drain(80, 195, 200);

    expect(attacker.currentHp).toBe(200);
    expect(events[0]).toMatchObject({ amount: 5 });
  });

  it("returns no event when attacker already at full HP", () => {
    const { attacker, events } = drain(80, 200, 200);

    expect(events).toHaveLength(0);
    expect(attacker.currentHp).toBe(200);
  });

  it("returns no event when last damage was 0", () => {
    const { attacker, events } = drain(0, 50, 200);

    expect(events).toHaveLength(0);
    expect(attacker.currentHp).toBe(50);
  });

  it("heals at least 1 HP when fraction × damage rounds to 0", () => {
    const { attacker, events } = drain(1, 50, 200, { fraction: 0.1 });

    expect(attacker.currentHp).toBe(51);
    expect(events[0]).toMatchObject({ amount: 1 });
  });

  it("liquid-ooze redirects the drain as backlash damage instead of healing the drainer", () => {
    const { attacker, events } = drain(80, 100, 200, { targetAbilityId: "liquid-ooze" });

    expect(attacker.currentHp).toBe(60);
    expect(events.some((event) => event.type === BattleEventType.AbilityActivated)).toBe(true);
    expect(events).toContainEqual({
      type: BattleEventType.DamageDealt,
      targetId: attacker.id,
      amount: 40,
      effectiveness: 1,
    });
    expect(events.some((event) => event.type === BattleEventType.HpRestored)).toBe(false);
  });

  it("liquid-ooze backlash can KO the drainer", () => {
    const { attacker, events } = drain(80, 30, 200, { targetAbilityId: "liquid-ooze" });

    expect(attacker.currentHp).toBe(0);
    expect(events).toContainEqual({
      type: BattleEventType.PokemonKo,
      pokemonId: attacker.id,
      countdownStart: 0,
    });
  });
});
