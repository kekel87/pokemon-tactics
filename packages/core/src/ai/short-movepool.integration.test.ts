import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { PlayerId } from "../enums/player-id";
import { buildItemTestEngine, buildMoveRegistry, MockPokemon } from "../testing";
import { createPrng } from "../utils/prng";
import { EASY_PROFILE, HARD_PROFILE } from "./ai-profiles";
import { pickScoredAction } from "./scored-ai";

const MAX_ACTIONS = 600;
const moveRegistry = buildMoveRegistry();
const roster = new Map(loadData().pokemon.map((pokemon) => [pokemon.id, pokemon]));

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
  for (let count = 0; count < MAX_ACTIONS; count++) {
    const active = state.pokemon.get(state.activePokemonId);
    if (active === undefined || [...state.pokemon.values()].some((mon) => mon.currentHp <= 0)) {
      return state;
    }
    const legal = engine.getLegalActions(active.playerId);
    const action = pickScoredAction(legal, state, moveRegistry, engine, profile, random);
    expect(engine.submitAction(active.playerId, action).success).toBe(true);
  }
  throw new Error(`${speciesId} never ends its battle`);
}

describe("AI with fewer than four moves", () => {
  it.each([
    ["cosmog", 2],
    ["cosmoem", 3],
    ["blipbug", 1],
    ["applin", 3],
  ])("plays %s and its %i moves until a K.O.", (speciesId, moveCount) => {
    expect(roster.get(speciesId)?.movepool).toHaveLength(moveCount);
    for (const profile of [EASY_PROFILE, HARD_PROFILE]) {
      const state = playToTheEnd(speciesId, profile);
      expect([...state.pokemon.values()].filter((mon) => mon.currentHp <= 0)).not.toEqual([]);
    }
  });
});
