import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import {
  buildRandomBattle,
  FORM_MOVES,
  FORM_SPECIES,
  isCallMove,
  pickRandomPlay,
} from "../testing";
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
const CASES = ([2, 3, 6] as const).flatMap((camps) =>
  SEEDS.slice(0, camps === 2 ? undefined : 30).map((seed) => [camps, seed, "anybody"] as const),
);
const FORM_CASES = SEEDS.map((seed) => [2, seed, "forms"] as const);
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

/** The events that may tell a change of stages, item, status or HP. */
const STAGE_EVENTS = /stat_|revived|baton_passed|transformed|entry_hazard|swapped|move_cancelled/;
const ITEM_EVENTS = /item|berry/;
const STATUS_EVENTS = /status_|beak_blast|entry_hazard|revived|move_cancelled/;
const HP_EVENTS =
  /damage|dealt|hp_restored|wish_healed|revived|_ko|substitute_posted|cursed|belly_drum|pain_split|endeavor|super_fang|collision|entry_hazard|future_sight|final_gambit|destiny_bond|one_hit|move_cancelled|form_changed/;
const FORM_EVENTS = /form_changed/;

type Seen = Record<"hp" | "stages" | "statuses" | "item" | "form", string>;

const visibleState = (state: BattleState): Map<string, Seen> =>
  new Map(
    [...state.pokemon.values()].map((mon) => [
      mon.id,
      {
        hp: String(mon.currentHp),
        stages: JSON.stringify(mon.statStages),
        statuses: JSON.stringify(mon.statusEffects.map((status) => status.type)),
        item: String(mon.heldItemId),
        form: mon.definitionId,
      },
    ]),
  );

/** What changed on a mon without any event of the right kind that names it. */
function silentChanges(
  before: ReadonlyMap<string, Seen>,
  state: BattleState,
  events: readonly BattleEvent[],
): string[] {
  const kinds = {
    hp: HP_EVENTS,
    stages: STAGE_EVENTS,
    statuses: STATUS_EVENTS,
    item: ITEM_EVENTS,
    form: FORM_EVENTS,
  };
  return [...visibleState(state)].flatMap(([id, now]) => {
    const said = events
      .filter((event) =>
        // Raising an ally tells nothing of the one that raises it.
        event.type === BattleEventType.PokemonRevived
          ? event.pokemonId === id
          : JSON.stringify(event).includes(`"${id}"`),
      )
      .map((event) => event.type);
    return (["hp", "stages", "statuses", "item", "form"] as const)
      .filter((key) => {
        const isFainted = state.pokemon.get(id)?.currentHp === 0 && key !== "hp";
        const hasChanged = now[key] !== before.get(id)?.[key];
        return hasChanged && !isFainted && !said.some((type) => kinds[key].test(type));
      })
      .map((key) => `${id}: ${key} ${before.get(id)?.[key]} to ${now[key]}, told ${said}`);
  });
}

describe("random battles", () => {
  it.each([...CASES, ...FORM_CASES])(
    "holds together from start to finish (%i camps, seed %i, %s)",
    (camps, seed, cast) => {
      const { engine, state, moveRegistry } =
        cast === "forms"
          ? buildRandomBattle(seed, FORM_MOVES, camps, FORM_SPECIES)
          : buildRandomBattle(seed, [], camps);
      const random = createPrng(seed);
      vi.spyOn(Math, "random").mockImplementation(random);

      const fainted = new Set<string>();
      let beforeStep = visibleState(state);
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
        if (action.kind === ActionKind.UndoMove) {
          // Its one event stands for the whole board: everybody gets back what the step cost them.
          expect(visibleState(state), context).toEqual(beforeStep);
        } else {
          expect(silentChanges(before, state, result.events), context).toEqual([]);
        }
        if (action.kind === ActionKind.Move) {
          beforeStep = before;
        }
        if (result.events.some((event) => event.type === BattleEventType.BattleEnded)) {
          return;
        }
      }
    },
    30_000,
  );
});
