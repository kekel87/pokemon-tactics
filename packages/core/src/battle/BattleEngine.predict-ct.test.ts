import { describe, expect, it } from "vitest";
import { buildCtTestEngine } from "../testing/build-ct-test-engine";
import { endActiveTurn } from "../testing/end-active-turn";
import { MockBattle } from "../testing/mock-battle";
import { MockMove } from "../testing/mock-move";
import { ALLY_TILE, endTurnsUntil, FOE_TILE, playMove, setupMove } from "../testing/play-move";
import { BattleEngine } from "./BattleEngine";

const TACKLE_ID = MockMove.physical.id;

describe("BattleEngine.predictCtTimeline", () => {
  it("returns [] if count is 0", () => {
    const { engine } = buildCtTestEngine({ fastSpeed: 90, slowSpeed: 20 });
    expect(engine.predictCtTimeline(0, TACKLE_ID)).toEqual([]);
  });

  it("returns exactly count entries", () => {
    const { engine } = buildCtTestEngine({ fastSpeed: 90, slowSpeed: 20 });
    const result = engine.predictCtTimeline(4, TACKLE_ID);
    expect(result).toHaveLength(4);
    for (const entry of result) {
      expect(entry).toHaveProperty("pokemonId");
      expect(entry).toHaveProperty("ct");
    }
  });

  it("KO'd pokemon do not appear in prediction", () => {
    const { engine } = buildCtTestEngine({ fastSpeed: 90, slowSpeed: 20, slowHp: 0 });
    const result = engine.predictCtTimeline(6, TACKLE_ID);
    const ids = result.map((e) => e.pokemonId);
    expect(ids).not.toContain("slow");
    expect(ids.every((id) => id === "fast")).toBe(true);
  });

  it("expensive move makes active pokemon appear later than a cheap move", () => {
    const expensiveMove = MockMove.fresh(MockMove.physical, {
      id: "hyper-beam",
      pp: 5,
      power: 150,
    });
    const pokemon1 = {
      ...MockBattle.player1Fast,
      id: "a",
      baseStats: { ...MockBattle.player1Fast.baseStats, speed: 90 },
      combatStats: { ...MockBattle.player1Fast.combatStats, speed: 90 },
      position: { x: 0, y: 0 },
    };
    const pokemon2 = {
      ...MockBattle.player2Slow,
      id: "b",
      baseStats: { ...MockBattle.player2Slow.baseStats, speed: 90 },
      combatStats: { ...MockBattle.player2Slow.combatStats, speed: 90 },
      position: { x: 4, y: 4 },
    };

    const stateForCheap = MockBattle.stateFrom([pokemon1, pokemon2]);
    const cheapEngine = new BattleEngine(stateForCheap, new Map([[TACKLE_ID, MockMove.physical]]));

    const stateForExpensive = MockBattle.stateFrom([pokemon1, pokemon2]);
    const expensiveEngine = new BattleEngine(
      stateForExpensive,
      new Map([[expensiveMove.id, expensiveMove]]),
    );

    const activeIdCheap = stateForCheap.activePokemonId;
    const activeIdExpensive = stateForExpensive.activePokemonId;

    const cheapTimeline = cheapEngine.predictCtTimeline(6, TACKLE_ID);
    const expensiveTimeline = expensiveEngine.predictCtTimeline(6, expensiveMove.id);

    const cheapFirstIndex = cheapTimeline.findIndex((e) => e.pokemonId === activeIdCheap);
    const expensiveFirstIndex = expensiveTimeline.findIndex(
      (e) => e.pokemonId === activeIdExpensive,
    );

    expect(expensiveFirstIndex).toBeGreaterThan(cheapFirstIndex);
  });

  it("returns valid entries without moveId (end-turn simulation)", () => {
    const { engine } = buildCtTestEngine({ fastSpeed: 90, slowSpeed: 20 });
    const result = engine.predictCtTimeline(6);
    expect(result).toHaveLength(6);
    const validIds = new Set(["fast", "slow"]);
    for (const entry of result) {
      expect(validIds).toContain(entry.pokemonId);
    }
  });

  it("all pokemon ids in prediction are valid pokemon ids", () => {
    const { engine } = buildCtTestEngine({ fastSpeed: 90, slowSpeed: 20 });
    const result = engine.predictCtTimeline(6, TACKLE_ID);
    const validIds = new Set(["fast", "slow"]);
    for (const entry of result) {
      expect(validIds).toContain(entry.pokemonId);
    }
  });

  it.each(["swords-dance", "hyper-beam"])(
    "%s once played weighs on the timeline before the turn ends, as announced and as billed",
    (moveId) => {
      const options = { foe: { currentHp: 9999, maxHp: 9999 } };
      const announced = setupMove(moveId, options).engine.predictCtTimeline(12, moveId);
      const battle = playMove(moveId, options);
      const told = battle.engine.predictCtTimeline(12);

      expect(told).toEqual(announced);
      const order = told.map(({ pokemonId }) => pokemonId);
      expect(endTurnsUntil(battle, "caster")).toEqual(order.slice(0, order.indexOf("caster")));
    },
  );

  const BULKY = { currentHp: 9999, maxHp: 9999 };

  it.each([
    { moveId: "after-you", at: ALLY_TILE },
    { moveId: "quash", at: FOE_TILE },
    { moveId: "spite", at: FOE_TILE },
  ])("tells what $moveId does to the order as soon as it is played", ({ moveId, at }) => {
    const battle = playMove(moveId, { at, foe: BULKY, ally: BULKY });
    const told = battle.engine.predictCtTimeline(8).map(({ pokemonId }) => pokemonId);

    const played: string[] = [];
    while (played.length < told.length) {
      const active = battle.state.pokemon.get(battle.state.activePokemonId);
      endActiveTurn(battle.engine, active?.orientation);
      played.push(battle.state.activePokemonId);
    }

    expect(told).toEqual(played);
  });
});
