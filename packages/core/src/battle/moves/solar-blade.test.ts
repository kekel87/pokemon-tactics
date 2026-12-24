import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { Weather } from "../../enums/weather";
import { buildMoveTestEngine, FOE_TILE, MockPokemon, setupMove } from "../../testing";

describe("solar-blade", () => {
  it("T1 charge locks caster on solar-blade without dealing damage", () => {
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player1,
      position: { x: 0, y: 0 },
      moveIds: ["solar-blade"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const defender = MockPokemon.fresh(MockPokemon.charmander, {
      id: "defender",
      playerId: PlayerId.Player2,
      position: { x: 1, y: 0 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([attacker, defender]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId: "solar-blade",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.MoveCharging);
    const casterState = state.pokemon.get(attacker.id);
    expect(casterState?.chargingMove?.moveId).toBe("solar-blade");
    expect(casterState?.lockedMoveId).toBe("solar-blade");
    expect(state.pokemon.get(defender.id)?.currentHp).toBe(MockPokemon.charmander.currentHp);
  });

  it("T2 fires damage when caster is already charging", () => {
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player1,
      position: { x: 0, y: 0 },
      moveIds: ["solar-blade"],
      chargingMove: { moveId: "solar-blade", targetPosition: { x: 0, y: 0 } },
      lockedMoveId: "solar-blade",
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const defender = MockPokemon.fresh(MockPokemon.charmander, {
      id: "defender",
      playerId: PlayerId.Player2,
      position: { x: 1, y: 0 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([attacker, defender]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId: "solar-blade",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.DamageDealt);
    const casterAfter = state.pokemon.get(attacker.id);
    expect(casterAfter?.chargingMove).toBeUndefined();
    expect(casterAfter?.lockedMoveId).toBeUndefined();
  });

  it("loses half its power whenever the weather hides the sun, like Lance-Soleil", () => {
    const foreseen = (moveId: string, weather: Weather) =>
      setupMove(moveId, { weather, foe: { currentHp: 9999, maxHp: 9999 } }).engine.estimateDamage(
        "caster",
        moveId,
        "foe",
        FOE_TILE,
      )?.max ?? 0;

    for (const moveId of ["solar-beam", "solar-blade"]) {
      const usual = foreseen(moveId, Weather.None);
      for (const weather of [Weather.Rain, Weather.Sandstorm, Weather.Snow]) {
        const ratio = foreseen(moveId, weather) / usual;
        expect(ratio, `${moveId} ${weather}`).toBeGreaterThan(0.45);
        expect(ratio, `${moveId} ${weather}`).toBeLessThan(0.55);
      }
      expect(foreseen(moveId, Weather.Sun)).toBe(usual);
    }
  });
});
