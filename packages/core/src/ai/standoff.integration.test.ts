import { loadAllPokemonTypes, loadData, typeChart } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { BattleEngine } from "../battle/BattleEngine";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { TerrainType } from "../enums/terrain-type";
import { MockBattle, MockPokemon } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { createPrng } from "../utils/prng";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { createHealingGuard } from "./healing-guard";
import { createRepetitionGuard } from "./repetition-guard";
import { pickScoredAction } from "./scored-ai";

/** Two teams that could wait for each other forever: someone has to walk. */
const MAX_ACTIONS = 300;
const moveRegistry = new Map(loadData().moves.map((move) => [move.id, move]));

function setup(
  foe: Partial<PokemonInstance>,
  self: Partial<PokemonInstance>,
  swampRows: number[],
  fallen: Position[] = [],
) {
  const mons = [
    MockPokemon.fresh(MockPokemon.base, { id: "p1", playerId: PlayerId.Player1, ...self }),
    MockPokemon.fresh(MockPokemon.base, { id: "p2", playerId: PlayerId.Player2, ...foe }),
    ...fallen.map((position, index) =>
      MockPokemon.fresh(MockPokemon.base, {
        id: `p1-fallen-${index}`,
        playerId: PlayerId.Player1,
        position,
        currentHp: 0,
      }),
    ),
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

/** Both sides play the profile, each with its own guards, as `AiTeamController` does. */
function isFinished(engine: BattleEngine, state: BattleState, profile: AiProfile): boolean {
  const newGuards = () => ({ repetition: createRepetitionGuard(), healing: createHealingGuard() });
  const guards = { [PlayerId.Player1]: newGuards(), [PlayerId.Player2]: newGuards() };
  const random = createPrng(1);

  for (let played = 0; played < MAX_ACTIONS; played++) {
    const playerId =
      state.pokemon.get(state.activePokemonId)?.playerId === PlayerId.Player1
        ? PlayerId.Player1
        : PlayerId.Player2;
    const action = pickScoredAction(
      engine.getLegalActions(playerId),
      state,
      moveRegistry,
      engine,
      profile,
      random,
      guards[playerId].repetition.observe(state),
      guards[playerId].healing.observe(state),
    );
    const { events } = engine.submitAction(playerId, action);
    if (events.some((event) => event.type === BattleEventType.BattleEnded)) {
      return true;
    }
  }
  return false;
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

      expect(isFinished(engine, state, profile)).toBe(true);
    },
    30_000,
  );

  // In the swamp a mon walks one tile a turn, so it can't step over a fallen one: it has to go round.
  it.each<[string, AiProfile]>([
    ["Facile", EASY_PROFILE],
    ["Moyenne", MEDIUM_PROFILE],
    ["Difficile", HARD_PROFILE],
  ])("go round the fallen that wall off the swamp (%s)", (_, profile) => {
    const derivedStats = { ...MockPokemon.base.derivedStats, movement: 2 };
    const { engine, state } = setup(
      { position: { x: 0, y: 9 }, moveIds: ["tackle"], derivedStats },
      { position: { x: 4, y: 1 }, moveIds: ["tackle"], derivedStats },
      [2, 3, 4, 5, 6, 7, 8],
      [1, 2, 3, 4].flatMap((x) => [
        { x, y: 2 },
        { x: 4 - x, y: 8 },
      ]),
    );

    expect(isFinished(engine, state, profile)).toBe(true);
  });

  it.each<[string, AiProfile]>([
    ["Facile", EASY_PROFILE],
    ["Moyenne", MEDIUM_PROFILE],
    ["Difficile", HARD_PROFILE],
  ])("walk through the magma when the fallen fill the only bridge (%s)", (_, profile) => {
    const bridge = [3, 4, 5, 6, 7];
    const { engine, state } = setup(
      { position: { x: 2, y: 9 }, moveIds: ["tackle"] },
      { position: { x: 2, y: 1 }, moveIds: ["tackle"] },
      [],
      bridge.map((y) => ({ x: 2, y })),
    );
    for (const y of bridge) {
      for (const x of [0, 1, 3, 4]) {
        MockBattle.setTile(state, x, y, { terrain: TerrainType.Magma });
      }
    }

    expect(isFinished(engine, state, profile)).toBe(true);
  });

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
