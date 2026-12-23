import { loadData, typeChart } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { BattleEngine } from "../battle/BattleEngine";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import type { PokemonType } from "../enums/pokemon-type";
import { TerrainType } from "../enums/terrain-type";
import { setupMove } from "../testing";
import { MockBattle } from "../testing/mock-battle";
import { MockPokemon } from "../testing/mock-pokemon";
import type { Action } from "../types/action";
import type { AiProfile } from "../types/ai-profile";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { createPrng } from "../utils/prng";
import { EASY_PROFILE, HARD_PROFILE } from "./ai-profiles";
import { MAX_REPETITION_SIGNAL } from "./repetition-guard";
import { isSamePlay, pickScoredAction } from "./scored-ai";

function fresh(base: PokemonInstance, overrides: Partial<PokemonInstance>): PokemonInstance {
  return {
    ...base,
    position: { ...base.position },
    statStages: { ...base.statStages },
    statusEffects: [],
    moveIds: [...base.moveIds],
    volatileStatuses: [],
    ...overrides,
  };
}

function buildEngine() {
  const data = loadData();
  const moveRegistry = new Map<string, MoveDefinition>();
  for (const move of data.moves) {
    moveRegistry.set(move.id, move);
  }
  const pokemonTypesMap = new Map<string, PokemonType[]>(data.pokemon.map((p) => [p.id, p.types]));

  const attacker = fresh(MockPokemon.charmander, {
    id: "p1-charmander",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
  });
  const defender = fresh(MockPokemon.bulbasaur, {
    id: "p2-bulbasaur",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 0 },
  });

  const random = createPrng(42);
  const state = MockBattle.stateFrom([attacker, defender], 6, 6);
  const engine = new BattleEngine(
    state,
    moveRegistry,
    typeChart,
    pokemonTypesMap,
    undefined,
    random,
    42,
  );
  return { engine, moveRegistry, random };
}

describe("pickScoredAction", () => {
  it("never takes a step back, even to break a standstill", () => {
    const { engine, moveRegistry } = buildEngine();
    const step = engine
      .getLegalActions(PlayerId.Player1)
      .find((action) => action.kind === ActionKind.Move);
    if (!step) {
      throw new Error("no step to take");
    }
    engine.submitAction(PlayerId.Player1, step);
    const choices = engine
      .getLegalActions(PlayerId.Player1)
      .filter((action) => action.kind !== ActionKind.UseMove);
    expect(choices.map((action) => action.kind)).toContain(ActionKind.UndoMove);

    const picked = pickScoredAction(
      choices,
      engine.getGameState(PlayerId.Player1),
      moveRegistry,
      engine,
      HARD_PROFILE,
      createPrng(1),
      MAX_REPETITION_SIGNAL,
    );

    expect(picked.kind).toBe(ActionKind.EndTurn);
  });

  it("with randomWeight=0, always picks the best-scored action", () => {
    const { engine, moveRegistry } = buildEngine();
    const deterministicProfile: AiProfile = { ...EASY_PROFILE, randomWeight: 0, topN: 1 };

    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);

    const result1 = pickScoredAction(
      legalActions,
      state,
      moveRegistry,
      engine,
      deterministicProfile,
      createPrng(1),
    );
    const result2 = pickScoredAction(
      legalActions,
      state,
      moveRegistry,
      engine,
      deterministicProfile,
      createPrng(99),
    );

    expect(result1).toEqual(result2);
  });

  it("with randomWeight=1, can pick different actions with different seeds", () => {
    const { engine, moveRegistry } = buildEngine();
    const randomProfile: AiProfile = { ...EASY_PROFILE, randomWeight: 1, topN: 10 };

    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);

    const results = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      const action = pickScoredAction(
        legalActions,
        state,
        moveRegistry,
        engine,
        randomProfile,
        createPrng(seed),
      );
      results.add(JSON.stringify(action));
    }

    expect(results.size).toBeGreaterThan(1);
  });

  it("always returns an action contained in legalActions", () => {
    const { engine, moveRegistry, random } = buildEngine();
    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);
    const action = pickScoredAction(
      legalActions,
      state,
      moveRegistry,
      engine,
      EASY_PROFILE,
      random,
    );
    expect(legalActions).toContainEqual(action);
  });

  it("throws on empty actions", () => {
    const { engine, moveRegistry, random } = buildEngine();
    const state = engine.getGameState(PlayerId.Player1);
    expect(() => pickScoredAction([], state, moveRegistry, engine, EASY_PROFILE, random)).toThrow(
      "No legal actions",
    );
  });

  it("keeps its usual pick while the loop signal stays tolerable", () => {
    const { engine, moveRegistry, random } = buildEngine();
    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);
    const pick = (repetitions: number) =>
      pickScoredAction(
        legalActions,
        state,
        moveRegistry,
        engine,
        HARD_PROFILE,
        random,
        repetitions,
      );

    expect(pick(2)).toEqual(pick(0));
  });

  it("plays something else once the loop signal passes the tolerance", () => {
    const { engine, moveRegistry, random } = buildEngine();
    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);
    const pick = (repetitions: number) =>
      pickScoredAction(
        legalActions,
        state,
        moveRegistry,
        engine,
        HARD_PROFILE,
        random,
        repetitions,
      );

    expect(pick(3)).not.toEqual(pick(0));
    expect(legalActions).toContainEqual(pick(3));
  });

  it("stays deterministic: the same signal always yields the same action", () => {
    const first = (() => {
      const { engine, moveRegistry, random } = buildEngine();
      const legalActions = engine.getLegalActions(PlayerId.Player1);
      const state = engine.getGameState(PlayerId.Player1);
      return pickScoredAction(legalActions, state, moveRegistry, engine, HARD_PROFILE, random, 3);
    })();
    const second = (() => {
      const { engine, moveRegistry, random } = buildEngine();
      const legalActions = engine.getLegalActions(PlayerId.Player1);
      const state = engine.getGameState(PlayerId.Player1);
      return pickScoredAction(legalActions, state, moveRegistry, engine, HARD_PROFILE, random, 3);
    })();

    expect(first).toEqual(second);
  });

  it("ignores anything past the cap, so a raw counter cannot push it further", () => {
    const { engine, moveRegistry, random } = buildEngine();
    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);
    const atCap = pickScoredAction(
      legalActions,
      state,
      moveRegistry,
      engine,
      HARD_PROFILE,
      random,
      MAX_REPETITION_SIGNAL,
    );
    const wayPastCap = pickScoredAction(
      legalActions,
      state,
      moveRegistry,
      engine,
      HARD_PROFILE,
      random,
      MAX_REPETITION_SIGNAL + 100,
    );

    expect(wayPastCap).toEqual(atCap);
    expect(legalActions).toContainEqual(wayPastCap);
  });

  it("stays deterministic when the profile does not estimate damage", () => {
    const run = () => {
      const { engine, moveRegistry } = buildEngine();
      const legalActions = engine.getLegalActions(PlayerId.Player1);
      const state = engine.getGameState(PlayerId.Player1);
      return [0, 1, 2, 3, 4].map(() =>
        pickScoredAction(legalActions, state, moveRegistry, engine, EASY_PROFILE, createPrng(7)),
      );
    };

    expect(EASY_PROFILE.capabilities.readsDamage).toBe(false);
    expect(run()).toEqual(run());
  });

  it("picks a legal action for a profile that does estimate damage", () => {
    const { engine, moveRegistry } = buildEngine();
    const legalActions = engine.getLegalActions(PlayerId.Player1);
    const state = engine.getGameState(PlayerId.Player1);
    const sighted = pickScoredAction(
      legalActions,
      state,
      moveRegistry,
      engine,
      HARD_PROFILE,
      createPrng(7),
    );

    expect(legalActions).toContainEqual(sighted);
    expect(HARD_PROFILE.capabilities.readsDamage).toBe(true);
  });
});

describe("isSamePlay", () => {
  const move = (...path: { x: number; y: number }[]): Action => ({
    kind: ActionKind.Move,
    pokemonId: "mon",
    path,
  });
  const use = (moveId: string, x: number): Action => ({
    kind: ActionKind.UseMove,
    pokemonId: "mon",
    moveId,
    targetPosition: { x, y: 0 },
  });
  const pass = (direction: Direction): Action => ({
    kind: ActionKind.EndTurn,
    pokemonId: "mon",
    direction,
  });

  it.each([
    ["two ways to the same tile", move({ x: 1, y: 0 }, { x: 1, y: 1 }), move({ x: 1, y: 1 }), true],
    ["two steps to different tiles", move({ x: 1, y: 0 }), move({ x: 0, y: 1 }), false],
    ["a move aimed elsewhere", use("ember", 1), use("ember", 2), true],
    ["two moves", use("ember", 1), use("scratch", 1), false],
    ["passing either way", pass(Direction.North), pass(Direction.South), true],
    ["a step and a pass", move({ x: 1, y: 0 }), pass(Direction.North), false],
  ])("%s", (_label, action, usual, isSame) => {
    expect(isSamePlay(action, usual)).toBe(isSame);
  });
});

describe("a move that calls another", () => {
  it.each([
    [TerrainType.Normal, true],
    [TerrainType.Lava, false],
  ])("aims a copied dash at the foe, unless it ends in lava (%s)", (terrain, strikes) => {
    const foePosition = { x: 5, y: 2 };
    const { engine, state } = setupMove("copycat", { foe: { position: foePosition } });
    state.lastMoveUsedGlobally = "wild-charge";
    MockBattle.setTile(state, 4, 2, { terrain });
    const moveRegistry = new Map(loadData().moves.map((move) => [move.id, move]));
    const copies = engine
      .getLegalActions(PlayerId.Player1)
      .filter((action) => action.kind === ActionKind.UseMove);

    const picked = pickScoredAction(copies, state, moveRegistry, engine, HARD_PROFILE, () => 0);

    if (picked.kind !== ActionKind.UseMove) {
      throw new Error("no move picked");
    }
    expect(engine.previewDash("caster", "copycat", picked.targetPosition)).toEqual({
      struck: strikes ? foePosition : null,
      isFatal: false,
    });
  });
});
