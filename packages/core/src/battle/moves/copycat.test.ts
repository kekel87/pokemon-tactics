import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { scoreAction } from "../../ai/action-scorer";
import { HARD_PROFILE } from "../../ai/ai-profiles";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import {
  ALLY_TILE,
  buildMoveTestEngine,
  CASTER_TILE,
  eventTypes,
  MockPokemon,
  setupMove,
} from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

describe("copycat", () => {
  const user = () =>
    MockPokemon.fresh(MockPokemon.pidgey, {
      playerId: PlayerId.Player1,
      position: { x: 1, y: 1 },
      moveIds: ["copycat"],
    });
  const foe = () =>
    MockPokemon.fresh(MockPokemon.bulbasaur, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 4 },
    });

  it("copies the last move used by anyone (identity revealed)", () => {
    const { engine, state } = buildMoveTestEngine([user(), foe()], { random: () => 0 });
    state.lastMoveUsedGlobally = "ember";

    const result = engine.prepareCalledMove("pidgey-1", "copycat");

    expect("failed" in result).toBe(false);
    if ("failed" in result) {
      return;
    }
    expect(result.reveal).toBe(true);
    expect(result.calledMoveId).toBe("ember");
  });

  it("fails when no move has been used yet", () => {
    const { engine } = buildMoveTestEngine([user(), foe()], { random: () => 0 });

    const result = engine.prepareCalledMove("pidgey-1", "copycat");

    expect("failed" in result).toBe(true);
  });

  describe("after Second Souffle", () => {
    const setup = (ally: Partial<PokemonInstance>, caster: Partial<PokemonInstance> = {}) => {
      const battle = setupMove("copycat", { ally, caster });
      battle.state.lastMoveUsedGlobally = "revival-blessing";
      return battle;
    };
    const copycatAt = (targetPosition: typeof CASTER_TILE) => ({
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "copycat",
      targetPosition,
    });

    it.each([
      ["nobody has fallen", {}, {}],
      ["the fallen lies too far", { currentHp: 0, position: { x: 5, y: 5 } }, {}],
      ["the user already raised someone", { currentHp: 0 }, { hasRevivedAlly: true }],
    ])("fails like with nothing to copy when %s", (_case, ally, caster) => {
      const { engine, state } = setup(ally, caster);
      expect(engine.prepareCalledMove("caster", "copycat")).toEqual({ failed: true });
      expect(engine.legalAimsOf("copycat")).toEqual([CASTER_TILE]);

      const result = engine.submitAction(PlayerId.Player1, copycatAt(CASTER_TILE));

      expect(result.success).toBe(true);
      expect(eventTypes(result.events)).toContain(BattleEventType.MoveCopyFailed);
      expect(state.pokemon.get("caster")?.pendingCalledMove).toBeUndefined();
      expect(engine.getLegalActions(PlayerId.Player1)).not.toEqual([]);
    });

    it("raises an ally in reach", () => {
      const { engine, state } = setup({ currentHp: 0 });
      engine.prepareCalledMove("caster", "copycat");

      engine.submitAction(PlayerId.Player1, copycatAt(ALLY_TILE));

      expect(state.pokemon.get("ally")?.currentHp).toBe(200);
    });

    it("is left alone by the AI with nobody to raise", () => {
      const moves = new Map(loadData().moves.map((move) => [move.id, move]));
      const score = (ally: Partial<PokemonInstance>) => {
        const { engine, state } = setup(ally);
        return scoreAction(copycatAt(CASTER_TILE), state, moves, engine, HARD_PROFILE);
      };
      expect(score({})).toBeLessThan(0);
      expect(score({ currentHp: 0 })).toBeGreaterThan(0);
    });
  });
});
