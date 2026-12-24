import { describe, expect, it } from "vitest";
import { AdventureItemId } from "../adventure/battle/adventure-item";
import { BattleEngine } from "../battle/BattleEngine";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { MockBattle } from "../testing/mock-battle";
import { MockPokemon } from "../testing/mock-pokemon";
import type { Action } from "../types/action";
import { createPrng } from "../utils/prng";
import { HARD_PROFILE } from "./ai-profiles";
import { createRepetitionGuard } from "./repetition-guard";
import { pickScoredAction } from "./scored-ai";

/** Même borne que `AiTeamController` : un tour qui ne finit pas sur EndTurn est une boucle. */
const MAX_ACTIONS_PER_TURN = 10;

function buildTrainerTurn(allyHp: number) {
  const trainer = MockPokemon.fresh(MockBattle.player2Slow, {
    id: "trainer",
    isTrainer: true,
    moveIds: [],
    position: { x: 3, y: 3 },
    baseStats: { hp: 100, attack: 50, defense: 50, spAttack: 50, spDefense: 50, speed: 250 },
  });
  const ally = MockPokemon.fresh(MockBattle.player2Slow, {
    id: "ally",
    currentHp: allyHp,
    position: { x: 3, y: 4 },
  });
  const foe = MockPokemon.fresh(MockBattle.player1Fast, { id: "foe", position: { x: 0, y: 0 } });
  const state = MockBattle.stateFrom([trainer, ally, foe]);
  state.adventure = {
    bags: { [PlayerId.Player2]: { [AdventureItemId.Potion]: 1 } },
    wildPlayerIds: [],
    trainerKoCountdown: {},
    capturedIds: [],
    healedIds: [],
  };
  const random = createPrng(7);
  const engine = new BattleEngine(state, new Map(), undefined, undefined, undefined, random);
  engine.pinActiveForTest("trainer");
  return { engine, state, random };
}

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
