import { abilityHandlers, loadAllPokemonTypes, loadData, typeChart } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HARD_PROFILE } from "../ai/ai-profiles";
import { pickScoredAction } from "../ai/scored-ai";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { TerrainType } from "../enums/terrain-type";
import { MockBattle, MockPokemon } from "../testing";
import type { Action } from "../types/action";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { createPrng } from "../utils/prng";
import { BattleEngine } from "./BattleEngine";

/**
 * Whole battles between mons with a random species, talent, item and four random moves, on a map with
 * random reliefs. No rule is checked here, only what must hold after any action. A failure names its
 * seed: replay it alone by reducing `SEEDS` to it.
 */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
const MAX_ACTIONS = 600;
const GRID_SIZE = 7;

const data = loadData();
const moveRegistry = new Map(data.moves.map((move) => [move.id, move]));
const pokemonTypes = loadAllPokemonTypes();

afterEach(() => {
  vi.restoreAllMocks();
});

function randomBattle(seed: number) {
  const random = createPrng(seed);
  vi.spyOn(Math, "random").mockImplementation(random);
  const pick = <T>(list: readonly T[]): T => {
    const picked = list[Math.floor(random() * list.length)];
    if (picked === undefined) {
      throw new Error("empty list");
    }
    return picked;
  };

  const team = Array.from({ length: 6 }, (_, index) => {
    const maxHp = 60 + Math.floor(random() * 300);
    const isFirstTeam = index < 3;
    return MockPokemon.fresh(MockPokemon.base, {
      id: `mon-${index}`,
      playerId: isFirstTeam ? PlayerId.Player1 : PlayerId.Player2,
      definitionId: pick(data.pokemon).id,
      abilityId: pick(abilityHandlers).id,
      heldItemId: pick(Object.values(HeldItemId)),
      gender: pick(Object.values(PokemonGender)),
      position: { x: 1 + (index % 3) * 2, y: isFirstTeam ? 2 : 4 },
      currentHp: maxHp,
      maxHp,
      moveIds: Array.from({ length: 4 }, () => pick(data.moves).id),
    });
  });
  const state = MockBattle.stateFrom(team, GRID_SIZE, GRID_SIZE);
  for (const tile of state.grid.flat()) {
    if (random() < 0.15) {
      tile.terrain = pick(Object.values(TerrainType));
    }
    if (random() < 0.15) {
      tile.height = pick([0.5, 1, 2]);
    }
  }
  const engine = new BattleEngine(
    state,
    moveRegistry,
    typeChart,
    pokemonTypes,
    undefined,
    undefined,
    seed,
    undefined,
    data.abilityRegistry,
    data.itemRegistry,
  );
  return { engine, state, random, pick };
}

const isCallMove = (action: Action): boolean =>
  action.kind === ActionKind.UseMove && moveRegistry.get(action.moveId)?.callMove !== undefined;

const isStanding = (pokemon: PokemonInstance): boolean => pokemon.currentHp > 0;

/** What is wrong with the board after an action, nothing when all is well. */
function anomalies(
  state: BattleState,
  events: readonly BattleEvent[],
  fainted: Set<string>,
): string[] {
  const found: string[] = [];
  const occupied = new Set<string>();
  for (const pokemon of state.pokemon.values()) {
    if (
      !Number.isInteger(pokemon.currentHp) ||
      pokemon.currentHp < 0 ||
      pokemon.currentHp > pokemon.maxHp
    ) {
      found.push(`${pokemon.id} has ${pokemon.currentHp}/${pokemon.maxHp} HP`);
    }
    if (Object.values(pokemon.statStages).some((stage) => Math.abs(stage) > 6)) {
      found.push(`${pokemon.id} has a stat beyond six stages`);
    }
    const tile = `${pokemon.position.x},${pokemon.position.y}`;
    if (isStanding(pokemon) && occupied.has(tile)) {
      found.push(`two mons on ${tile}`);
    }
    if (isStanding(pokemon)) {
      occupied.add(tile);
      if (state.grid[pokemon.position.y]?.[pokemon.position.x]?.occupantId !== pokemon.id) {
        found.push(`${pokemon.id} is not on the tile it stands on`);
      }
    }
    const faints = events.filter(
      (event) => event.type === BattleEventType.PokemonKo && event.pokemonId === pokemon.id,
    );
    if (!isStanding(pokemon) && faints.length > 1) {
      found.push(`${pokemon.id} fainted twice`);
    }
    if (isStanding(pokemon)) {
      fainted.delete(pokemon.id);
    } else if (!fainted.has(pokemon.id)) {
      fainted.add(pokemon.id);
      if (faints.length === 0) {
        found.push(`${pokemon.id} fainted without a word`);
      }
    }
  }
  const camps = new Set([...state.pokemon.values()].filter(isStanding).map((mon) => mon.playerId));
  const end = events.find((event) => event.type === BattleEventType.BattleEnded);
  const isOver = end !== undefined;
  if (end?.type === BattleEventType.BattleEnded && end.winnerId !== ([...camps][0] ?? null)) {
    found.push(`${end.winnerId} declared the winner`);
  }
  if (isOver !== camps.size < 2) {
    found.push(`${camps.size} teams standing, battle ${isOver ? "over" : "still on"}`);
  }
  const active = state.pokemon.get(state.activePokemonId);
  if (!isOver && !(active && isStanding(active))) {
    found.push(`the turn belongs to ${state.activePokemonId}, who has fainted`);
  }
  return found;
}

describe("random battles", () => {
  it.each(SEEDS)("holds together from start to finish (seed %i)", (seed) => {
    const { engine, state, random, pick } = randomBattle(seed);

    const fainted = new Set<string>();
    for (let played = 0; played < MAX_ACTIONS; played++) {
      const active = state.pokemon.get(state.activePokemonId);
      if (!active) {
        throw new Error("nobody's turn");
      }
      const legal = engine.getLegalActions(active.playerId);
      const kind = pick([...new Set(legal.map((action) => action.kind))]);
      const action =
        random() < 0.4
          ? pickScoredAction(legal, state, moveRegistry, engine, HARD_PROFILE, random)
          : pick(legal.filter((candidate) => candidate.kind === kind));

      const result = engine.submitAction(active.playerId, action);
      // The move called by Métronome and the like may have no tile to aim at: the player picks again.
      if (!result.success && isCallMove(action)) {
        continue;
      }
      const context = `action ${played}: ${JSON.stringify(action)}`;
      expect(result.error, context).toBeUndefined();
      expect(anomalies(state, result.events, fainted), context).toEqual([]);
      if (result.events.some((event) => event.type === BattleEventType.BattleEnded)) {
        return;
      }
    }
  });
});
