import {
  ActionKind,
  BattleEventType,
  createPrng,
  EASY_PROFILE,
  HARD_PROFILE,
  PlayerId,
} from "@pokemon-tactic/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiTeamController } from "./AiTeamController";
import { createBattle } from "./BattleSetup";

function buildAiController(profile = EASY_PROFILE) {
  const battleSetup = createBattle();
  const aiController = new AiTeamController(
    battleSetup.engine,
    PlayerId.Player2,
    profile,
    createPrng(42),
    battleSetup.moveDefinitions,
  );
  return { battleSetup, aiController };
}

function skipToAiTurn(engine: ReturnType<typeof createBattle>["engine"]) {
  for (let i = 0; i < 20; i++) {
    const state = engine.getGameState(PlayerId.Player1);
    const activePokemonId = state.activePokemonId;
    const activePokemon = activePokemonId ? state.pokemon.get(activePokemonId) : undefined;
    if (activePokemon?.playerId === PlayerId.Player2) {
      return;
    }
    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const endTurn = legalActions.find((a) => a.kind === ActionKind.EndTurn);
    if (!endTurn) {
      break;
    }
    engine.submitAction(PlayerId.Player1, endTurn);
  }
}

afterEach(() => vi.restoreAllMocks());

describe("AiTeamController", () => {
  it("returns empty events when it is not the AI's turn", () => {
    const { battleSetup, aiController } = buildAiController();
    const state = battleSetup.engine.getGameState(PlayerId.Player1);
    const activePokemonId = state.activePokemonId;
    const activePokemon = activePokemonId ? state.pokemon.get(activePokemonId) : undefined;

    if (activePokemon?.playerId === PlayerId.Player1) {
      const events = aiController.playTurn();
      expect(events).toEqual([]);
    }
  });

  it("plays a full turn and returns events when it is the AI's turn", () => {
    const { battleSetup, aiController } = buildAiController();
    skipToAiTurn(battleSetup.engine);

    expect(aiController.isAiTurn()).toBe(true);
    const events = aiController.playTurn();
    expect(events.length).toBeGreaterThan(0);
  });

  it("gives up a play the engine refuses, and still ends its turn", () => {
    const { battleSetup, aiController } = buildAiController(HARD_PROFILE);
    const { engine } = battleSetup;
    skipToAiTurn(engine);
    const submit = engine.submitAction.bind(engine);
    const refusals: string[] = [];
    vi.spyOn(engine, "submitAction").mockImplementation((playerId, action) => {
      if (action.kind === ActionKind.EndTurn) {
        return submit(playerId, action);
      }
      refusals.push(action.kind === ActionKind.UseMove ? action.moveId : JSON.stringify(action));
      return { success: false, events: [] };
    });
    const events = aiController.playTurn();

    expect(refusals.length).toBeGreaterThan(0);
    expect(new Set(refusals).size).toBe(refusals.length);
    expect(events.map((event) => event.type)).toContain(BattleEventType.TurnEnded);
  }, 30_000);
});
