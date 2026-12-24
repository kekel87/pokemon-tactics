import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { buildTrainerTurn } from "../testing/build-trainer-turn";
import type { Action } from "../types/action";
import { HARD_PROFILE } from "./ai-profiles";
import { createRepetitionGuard } from "./repetition-guard";
import { pickScoredAction } from "./scored-ai";

/** Même borne que `AiTeamController` : un tour qui ne finit pas sur EndTurn est une boucle. */
const MAX_ACTIONS_PER_TURN = 10;

function playAiTurn(allyHp: number): { played: Action[]; nextActorId: string | undefined } {
  const { engine, state, random } = buildTrainerTurn(allyHp);
  expect(state.pokemon.get(state.activePokemonId ?? "")?.isTrainer).toBe(true);
  const guard = createRepetitionGuard();
  const played: Action[] = [];
  for (let step = 0; step < MAX_ACTIONS_PER_TURN; step++) {
    const legal = engine.getLegalActions(PlayerId.Player2);
    if (legal.length === 0) {
      break;
    }
    const action = pickScoredAction(
      legal,
      state,
      new Map(),
      engine,
      HARD_PROFILE,
      random,
      guard.observe(state),
    );
    engine.submitAction(PlayerId.Player2, action);
    played.push(action);
    if (action.kind === ActionKind.EndTurn) {
      break;
    }
  }
  return { played, nextActorId: state.activePokemonId };
}

describe("AI trainer turn (plan 255)", () => {
  it("ends its turn when no item is worth using", () => {
    const { played, nextActorId } = playAiTurn(100);
    expect(played.at(-1)?.kind).toBe(ActionKind.EndTurn);
    expect(played.some((action) => action.kind === ActionKind.UseItem)).toBe(false);
    expect(nextActorId).not.toBe("trainer");
  });

  it("heals a badly hurt ally, then ends its turn", () => {
    const { played, nextActorId } = playAiTurn(10);
    expect(played.some((action) => action.kind === ActionKind.UseItem)).toBe(true);
    expect(played.at(-1)?.kind).toBe(ActionKind.EndTurn);
    expect(nextActorId).not.toBe("trainer");
  });
});
