import { loadAllPokemonTypes, loadData, typeChart } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { BattleEngine } from "../battle/BattleEngine";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { TerrainType } from "../enums/terrain-type";
import { MockBattle, MockPokemon } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import { createPrng } from "../utils/prng";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { createRepetitionGuard } from "./repetition-guard";
import { pickScoredAction } from "./scored-ai";

/** Two teams that could wait for each other forever: someone has to walk. */
const MAX_ACTIONS = 300;
const moveRegistry = new Map(loadData().moves.map((move) => [move.id, move]));

function setup(foe: Partial<PokemonInstance>, self: Partial<PokemonInstance>, swampRows: number[]) {
  const mons = [
    MockPokemon.fresh(MockPokemon.base, { id: "p1", playerId: PlayerId.Player1, ...self }),
    MockPokemon.fresh(MockPokemon.base, { id: "p2", playerId: PlayerId.Player2, ...foe }),
  ];
  const state = MockBattle.stateFrom(mons, 5, 11);
  for (const y of swampRows) {
    for (let x = 0; x < 5; x++) {
      MockBattle.setTile(state, x, y, { terrain: TerrainType.Swamp });
    }
  }
  const engine = new BattleEngine(
    state,
    moveRegistry,
    typeChart,
    loadAllPokemonTypes(),
    undefined,
    createPrng(1),
  );
  return { engine, state };
}

describe("two AIs facing each other", () => {
  it.each<[string, AiProfile, number]>([
    ["Facile", EASY_PROFILE, 4],
    ["Facile", EASY_PROFILE, 2],
    ["Moyenne", MEDIUM_PROFILE, 4],
    ["Moyenne", MEDIUM_PROFILE, 2],
    ["Difficile", HARD_PROFILE, 4],
    ["Difficile", HARD_PROFILE, 2],
  ])(
    "cross the swamp between them and finish the battle (%s, movement %i)",
    (_, profile, movement) => {
      const derivedStats = { ...MockPokemon.base.derivedStats, movement };
      const { engine, state } = setup(
        { position: { x: 2, y: 10 }, moveIds: ["tackle"], derivedStats },
        { position: { x: 2, y: 0 }, moveIds: ["tackle"], derivedStats },
        [2, 3, 4, 5, 6, 7, 8],
      );
      const guards = new Map(
        [PlayerId.Player1, PlayerId.Player2].map((id) => [id as string, createRepetitionGuard()]),
      );
      const random = createPrng(1);

      for (let played = 0; played < MAX_ACTIONS; played++) {
        const playerId = state.pokemon.get(state.activePokemonId)?.playerId ?? "";
        const action = pickScoredAction(
          engine.getLegalActions(playerId),
          state,
          moveRegistry,
          engine,
          profile,
          random,
          guards.get(playerId)?.observe(state),
        );
        const { events } = engine.submitAction(playerId, action);
        if (events.some((event) => event.type === BattleEventType.BattleEnded)) {
          return;
        }
      }
      throw new Error("still going");
    },
    30_000,
  );

  it.each<[string, AiProfile]>([
    ["Facile", EASY_PROFILE],
    ["Moyenne", MEDIUM_PROFILE],
    ["Difficile", HARD_PROFILE],
  ])("step into the swamp even when slow (%s)", (_, profile) => {
    const slow = { ...MockPokemon.base.derivedStats, movement: 2 };
    const { engine, state } = setup(
      { position: { x: 2, y: 10 }, moveIds: ["tackle"] },
      { position: { x: 2, y: 1 }, moveIds: ["tackle"], derivedStats: slow },
      [2, 3, 4, 5, 6, 7, 8],
    );
    state.activePokemonId = "p1";
    const legal = engine.getLegalActions(PlayerId.Player1);

    expect(pickScoredAction(legal, state, moveRegistry, engine, profile, () => 0)).toMatchObject({
      kind: ActionKind.Move,
      path: [{ x: 2, y: 2 }],
    });
  });

  it("dare the first step once the battle repeats itself", () => {
    const { engine, state } = setup(
      { position: { x: 2, y: 9 }, moveIds: ["earthquake", "ember"] },
      { position: { x: 2, y: 2 }, moveIds: ["tackle"], currentHp: 5 },
      [],
    );
    state.activePokemonId = "p1";
    const play = (repetitions: number) =>
      pickScoredAction(
        engine.getLegalActions(PlayerId.Player1),
        state,
        moveRegistry,
        engine,
        HARD_PROFILE,
        () => 0,
        repetitions,
      );

    expect(play(0).kind).toBe(ActionKind.EndTurn);
    expect(play(3).kind).toBe(ActionKind.Move);
  });

  it("never turn their back to break a loop", () => {
    const { engine, state } = setup(
      { position: { x: 1, y: 0 }, definitionId: "gastly", moveIds: ["ember"] },
      { position: { x: 0, y: 0 }, moveIds: ["tackle"] },
      [],
    );
    state.activePokemonId = "p1";
    const play = (repetitions: number) => {
      const legal = engine
        .getLegalActions(PlayerId.Player1)
        .filter((action) => action.kind !== ActionKind.Move);
      return pickScoredAction(
        legal,
        state,
        moveRegistry,
        engine,
        HARD_PROFILE,
        () => 0,
        repetitions,
      );
    };
    expect(play(0).kind).toBe(ActionKind.EndTurn);
    expect(play(3)).toEqual(play(0));
  });
});
