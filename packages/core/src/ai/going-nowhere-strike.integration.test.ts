import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { FOE_TILE, MockPokemon, setupMove } from "../testing";
import { HARD_PROFILE } from "./ai-profiles";
import { pickScoredAction } from "./scored-ai";

const moveRegistry = new Map(loadData().moves.map((move) => [move.id, move]));

function choiceOf(isGoingNowhere: boolean) {
  const { engine, state } = setupMove("outrage", {
    caster: { definitionId: "girafarig" },
    foe: {
      definitionId: "archaludon",
      maxHp: 4000,
      currentHp: 4000,
      moveIds: ["reflect"],
      statStages: { ...MockPokemon.base.statStages, [StatName.Defense]: 6 },
    },
  });
  return pickScoredAction(
    engine.getLegalActions(PlayerId.Player1),
    state,
    moveRegistry,
    engine,
    { ...HARD_PROFILE, randomWeight: 0 },
    () => 0,
    0,
    isGoingNowhere,
  );
}

describe("un combat qui n'avance plus", () => {
  it("pousse l'IA à frapper avec Colère, qu'elle juge d'ordinaire trop coûteuse", () => {
    expect(choiceOf(false)).not.toMatchObject({ kind: ActionKind.UseMove });
    expect(choiceOf(true)).toMatchObject({
      kind: ActionKind.UseMove,
      moveId: "outrage",
      targetPosition: FOE_TILE,
    });
  });
});
