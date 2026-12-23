import { afterEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { buildRandomBattle, isCallMove, pickRandomPlay } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { createPrng } from "../utils/prng";

/**
 * Whole battles between mons with a random species, talent, item and four random moves, on a map with
 * random reliefs. No rule is checked here, only what must hold after any action. A failure names its
 * seed: replay it alone by reducing `SEEDS` to it.
 */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
const MAX_ACTIONS = 600;

afterEach(() => {
  vi.restoreAllMocks();
});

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

/** What a player sees of a mon: any change must come with an event that names it. */
const visibleState = (state: BattleState): Map<string, string> =>
  new Map(
    [...state.pokemon.values()].map((mon) => [
      mon.id,
      JSON.stringify([mon.currentHp, mon.statStages, mon.statusEffects, mon.heldItemId]),
    ]),
  );

function silentChanges(
  before: ReadonlyMap<string, string>,
  state: BattleState,
  events: readonly BattleEvent[],
): string[] {
  const said = JSON.stringify(events);
  return [...visibleState(state)]
    .filter(([id, now]) => now !== before.get(id) && !said.includes(`"${id}"`))
    .map(([id, now]) => `${id} changed without a word: ${before.get(id)} to ${now}`);
}

describe("random battles", () => {
  it.each(SEEDS)("holds together from start to finish (seed %i)", (seed) => {
    const { engine, state, moveRegistry } = buildRandomBattle(seed);
    const random = createPrng(seed);
    vi.spyOn(Math, "random").mockImplementation(random);

    const fainted = new Set<string>();
    for (let played = 0; played < MAX_ACTIONS; played++) {
      const active = state.pokemon.get(state.activePokemonId);
      if (!active) {
        throw new Error("nobody's turn");
      }
      const action = pickRandomPlay(engine, moveRegistry, random);
      const before = visibleState(state);
      const result = engine.submitAction(active.playerId, action);
      // The move called by Métronome and the like may have no tile to aim at: the player picks again.
      if (!result.success && isCallMove(action, moveRegistry)) {
        continue;
      }
      const context = `action ${played}: ${JSON.stringify(action)}`;
      expect(result.error, context).toBeUndefined();
      expect(anomalies(state, result.events, fainted), context).toEqual([]);
      expect(silentChanges(before, state, result.events), context).toEqual([]);
      if (result.events.some((event) => event.type === BattleEventType.BattleEnded)) {
        return;
      }
    }
  });
});
