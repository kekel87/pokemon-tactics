import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { buildItemTestEngine, buildMoveRegistry, MockPokemon } from "../testing";
import { createPrng } from "../utils/prng";
import { EASY_PROFILE, HARD_PROFILE } from "./ai-profiles";
import { pickScoredAction } from "./scored-ai";

const MAX_ACTIONS = 600;
const moveRegistry = buildMoveRegistry();
const roster = new Map(loadData().pokemon.map((pokemon) => [pokemon.id, pokemon]));

beforeEach(() => {
  vi.spyOn(Math, "random").mockImplementation(createPrng(2));
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** `speciesId` with every move it can learn here, against a plain attacker, the AI on both sides. */
function playToTheEnd(speciesId: string, profile: typeof EASY_PROFILE) {
  const species = roster.get(speciesId);
  if (species === undefined) {
    throw new Error(`${speciesId} is not on the roster`);
  }
  const { engine, state } = buildItemTestEngine([
    MockPokemon.fresh(MockPokemon.base, {
      id: "weak",
      definitionId: speciesId,
      abilityId: species.abilityId,
      playerId: PlayerId.Player1,
      position: { x: 1, y: 1 },
      moveIds: species.movepool,
    }),
    MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 4 },
      moveIds: ["shadow-ball"],
    }),
  ]);
  const random = createPrng(1);
  /** The moves the short-handed mon used. */
  const played = new Set<string>();
  for (let count = 0; count < MAX_ACTIONS; count++) {
    const active = state.pokemon.get(state.activePokemonId);
    if (active === undefined || [...state.pokemon.values()].some((mon) => mon.currentHp <= 0)) {
      return { state, played };
    }
    const legal = engine.getLegalActions(active.playerId);
    const action = pickScoredAction(legal, state, moveRegistry, engine, profile, random);
    if (active.id === "weak" && action.kind === ActionKind.UseMove) {
      played.add(action.moveId);
    }
    expect(engine.submitAction(active.playerId, action).success).toBe(true);
  }
  throw new Error(`${speciesId} never ends its battle`);
}

describe("AI with fewer than four moves", () => {
  // Without an attack that hurts, the mon can only lose; with one, it beats a foe it outplays.
  it.each([
    ["cosmog", 2, "weak"],
    ["cosmoem", 3, "weak"],
    ["blipbug", 1, "attacker"],
    ["applin", 3, "attacker"],
  ])("plays %s and its %i moves until %s faints", (speciesId, moveCount, loser) => {
    const movepool = roster.get(speciesId)?.movepool ?? [];
    expect(movepool).toHaveLength(moveCount);
    for (const profile of [EASY_PROFILE, HARD_PROFILE]) {
      const { state, played } = playToTheEnd(speciesId, profile);
      const fainted = [...state.pokemon.values()].filter((mon) => mon.currentHp <= 0);
      expect(fainted.map(({ id }) => id)).toEqual([loser]);
      expect(movepool).toEqual(expect.arrayContaining([...played]));
      expect(played.size > 0 || loser === "weak").toBe(true);
    }
  });
});
