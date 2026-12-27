import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { buildMoveTestEngine, eventTypes, MockPokemon, playMove, volatile } from "../../testing";

function setup(foeHp: number) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["super-fang"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 0 },
    currentHp: foeHp,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  return buildMoveTestEngine([caster, foe], { random: () => 0 });
}

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("super-fang", () => {
  it("deals damage equal to half the target's current HP", () => {
    const { engine, state } = setup(120);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "super-fang",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.SuperFangApplied);
    expect(state.pokemon.get("foe")?.currentHp).toBe(60);
  });

  it("deals at least 1 and can KO a target at 1 HP", () => {
    const { engine, state } = setup(1);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "super-fang",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.events.map((event) => event.type)).toContain(BattleEventType.SuperFangApplied);
    expect(state.pokemon.get("foe")?.currentHp).toBe(0);
  });

  it.each(["super-fang", "natures-madness", "ruination"])(
    "%s knocks out a foe on its last HP, and ends the battle",
    (moveId) => {
      const { events, foe } = playMove(moveId, { foe: { currentHp: 1, maxHp: 400 } });

      expect(foe.currentHp).toBe(0);
      expect(eventTypes(events)).toEqual([
        BattleEventType.MoveStarted,
        BattleEventType.SuperFangApplied,
        BattleEventType.PokemonKo,
        BattleEventType.PokemonEliminated,
        BattleEventType.PlayerEliminated,
        BattleEventType.BattleEnded,
      ]);
    },
  );

  it("takes its user down with a foe under Lien du Destin", () => {
    const { caster, foe } = playMove("super-fang", {
      foe: { currentHp: 1, maxHp: 400, ...volatile(StatusType.DestinyBond) },
    });

    expect([caster.currentHp, foe.currentHp]).toEqual([0, 0]);
  });

  it("leaves 1 HP to a foe that holds on with Ténacité", () => {
    const { foe } = playMove("super-fang", {
      foe: {
        currentHp: 1,
        maxHp: 400,
        activeDefense: { kind: DefensiveKind.Endure, appliedAtAction: 0 },
      },
    });

    expect(foe.currentHp).toBe(1);
  });
});
