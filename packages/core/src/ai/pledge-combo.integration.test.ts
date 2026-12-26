import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { setupMove } from "../testing";
import { HARD_PROFILE } from "./ai-profiles";
import { pickScoredAction } from "./scored-ai";

const moveRegistry = new Map(loadData().moves.map((move) => [move.id, move]));

function moveChosenAfter(previous: string | undefined): string | undefined {
  const { engine, state } = setupMove("fire-pledge", {
    caster: { moveIds: ["fire-pledge", "flamethrower"] },
  });
  state.lastTeamActionMoveId = previous === undefined ? {} : { [PlayerId.Player1]: previous };
  const action = pickScoredAction(
    engine.getLegalActions(PlayerId.Player1).filter(({ kind }) => kind === ActionKind.UseMove),
    state,
    moveRegistry,
    engine,
    { ...HARD_PROFILE, randomWeight: 0 },
    () => 0,
  );
  return action.kind === ActionKind.UseMove ? action.moveId : undefined;
}

describe("the hard AI with a pledge", () => {
  it("prefers it to Flamethrower once the team has just used another one", () => {
    expect(moveChosenAfter("grass-pledge")).toBe("fire-pledge");
  });

  it("doesn't go for it without the combination", () => {
    expect(moveChosenAfter(undefined)).toBe("flamethrower");
    expect(moveChosenAfter("fire-pledge")).toBe("flamethrower");
  });
});
