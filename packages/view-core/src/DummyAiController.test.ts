import { ActionKind, Direction, PlayerId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { DummyAiController } from "./DummyAiController";
import { createSandboxBattle, sandboxInstanceId } from "./SandboxSetup";
import { DEFAULT_SANDBOX_CONFIG } from "./sandbox-config.js";

const DUMMY = sandboxInstanceId(1, 0, "dummy");

function skipPlayerTurn(result: ReturnType<typeof createSandboxBattle>): void {
  const actions = result.engine.getLegalActions(PlayerId.Player1);
  const endTurn = actions.find(
    (a) => a.kind === ActionKind.EndTurn && a.direction === Direction.North,
  );
  if (endTurn) {
    result.engine.submitAction(PlayerId.Player1, endTurn);
  }
}

function skipToDummyTurn(result: ReturnType<typeof createSandboxBattle>): void {
  for (let i = 0; i < 20 && result.state.activePokemonId !== DUMMY; i++) {
    const endTurn = result.engine
      .getLegalActions(PlayerId.Player1)
      .find((a) => a.kind === ActionKind.EndTurn);
    if (!endTurn) {
      break;
    }
    result.engine.submitAction(PlayerId.Player1, endTurn);
  }
}

describe("DummyAiController", () => {
  it("plays EndTurn when no move assigned (passive mode)", () => {
    const result = createSandboxBattle(DEFAULT_SANDBOX_CONFIG);
    const dummy = new DummyAiController(
      result.engine,
      PlayerId.Player2,
      DUMMY,
      null,
      Direction.South,
    );

    if (result.state.activePokemonId !== DUMMY) {
      const endTurnAction = result.engine
        .getLegalActions(PlayerId.Player1)
        .find((a) => a.kind === ActionKind.EndTurn);
      if (endTurnAction) {
        result.engine.submitAction(PlayerId.Player1, endTurnAction);
      }
    }

    expect(result.state.activePokemonId).toBe(DUMMY);
    dummy.playTurn();
    expect(result.state.activePokemonId).not.toBe(DUMMY);
  });

  it("plays assigned move when legal then ends turn", () => {
    const result = createSandboxBattle(DEFAULT_SANDBOX_CONFIG);
    const dummy = new DummyAiController(
      result.engine,
      PlayerId.Player2,
      DUMMY,
      "protect",
      Direction.South,
    );

    skipToDummyTurn(result);
    const events = dummy.playTurn();
    expect(events.length).toBeGreaterThan(0);
    expect(result.state.activePokemonId).not.toBe(DUMMY);
  });

  it("falls back to EndTurn when assigned move is not legal", () => {
    const result = createSandboxBattle(DEFAULT_SANDBOX_CONFIG);
    const dummy = new DummyAiController(
      result.engine,
      PlayerId.Player2,
      DUMMY,
      "fake-move-id",
      Direction.South,
    );

    skipToDummyTurn(result);
    const events = dummy.playTurn();
    expect(events.length).toBeGreaterThan(0);
    expect(result.state.activePokemonId).not.toBe(DUMMY);
  });

  it("does nothing when it is not the dummy turn", () => {
    const result = createSandboxBattle(DEFAULT_SANDBOX_CONFIG);
    const dummy = new DummyAiController(
      result.engine,
      PlayerId.Player2,
      DUMMY,
      null,
      Direction.South,
    );

    skipToDummyTurn(result);
    dummy.playTurn();
    skipPlayerTurn(result);

    const activeBefore = result.state.activePokemonId;
    const wrongDummy = new DummyAiController(
      result.engine,
      PlayerId.Player2,
      "p2-nonexistent",
      null,
      Direction.South,
    );
    const events = wrongDummy.playTurn();
    expect(events).toEqual([]);
    expect(result.state.activePokemonId).toBe(activeBefore);
  });

  it("ends the turn of a passive team 1 that acts first", () => {
    const result = createSandboxBattle({
      ...DEFAULT_SANDBOX_CONFIG,
      teams: [
        { control: "passive", members: [{ pokemon: "electrode", moves: ["protect"] }] },
        { control: "player", members: [{ pokemon: "snorlax" }] },
      ],
    });
    const first = sandboxInstanceId(0, 0, "electrode");
    expect(result.state.activePokemonId).toBe(first);

    const events = new DummyAiController(
      result.engine,
      PlayerId.Player1,
      first,
      "protect",
      Direction.South,
    ).playTurn();

    expect(events.length).toBeGreaterThan(0);
    expect(result.state.activePokemonId).not.toBe(first);
  });
});
