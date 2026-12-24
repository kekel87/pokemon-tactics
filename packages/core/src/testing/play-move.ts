import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import type { StatusType } from "../enums/status-type";
import type { Weather } from "../enums/weather";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { buildItemTestEngine } from "./build-item-test-engine";
import { damageTo } from "./damage-events";
import { endActiveTurn } from "./end-active-turn";
import { MockPokemon } from "./mock-pokemon";

/** Tile of the caster in `playMove`, and the target of its self-cast moves. */
export const CASTER_TILE: Position = { x: 2, y: 2 };
/** Tile of the foe in `playMove`, right in front of the caster. */
export const FOE_TILE: Position = { x: 3, y: 2 };
/** Tile of the optional ally in `playMove`. */
export const ALLY_TILE: Position = { x: 2, y: 3 };

interface PlayMoveOptions {
  caster?: Partial<PokemonInstance>;
  foe?: Partial<PokemonInstance>;
  ally?: Partial<PokemonInstance>;
  /** Target tile, the foe's by default. */
  at?: Position;
  weather?: Weather;
}

function sturdyMon(
  id: string,
  playerId: PlayerId,
  overrides: Partial<PokemonInstance>,
): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id,
    playerId,
    currentHp: 400,
    maxHp: 400,
    orientation: Direction.West,
    ...overrides,
  });
}

/** The caster facing a foe, an ally beside it if asked for. The caster is the active mon. */
export function setupMove(moveId: string, options: PlayMoveOptions = {}) {
  const team = [
    sturdyMon("caster", PlayerId.Player1, {
      position: CASTER_TILE,
      orientation: Direction.East,
      moveIds: [moveId],
      ...options.caster,
    }),
    sturdyMon("foe", PlayerId.Player2, { position: FOE_TILE, ...options.foe }),
    ...(options.ally
      ? [sturdyMon("ally", PlayerId.Player1, { position: ALLY_TILE, ...options.ally })]
      : []),
  ];
  const built = buildItemTestEngine(team);
  if (options.weather !== undefined) {
    built.state.weather = options.weather;
    built.state.weatherTurnsRemaining = 5;
  }
  return built;
}

/** Play one move on the `setupMove` board and hand back everybody's state. */
export function playMove(moveId: string, options: PlayMoveOptions = {}) {
  const { engine, state } = setupMove(moveId, options);
  const aim = options.at ?? FOE_TILE;
  const forecast = engine.previewMove("caster", moveId, "foe", aim)?.damage ?? null;
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: aim,
  });
  if (!result.success) {
    throw new Error(`${moveId} was refused: ${result.error ?? "unknown"}`);
  }
  const get = (id: string): PokemonInstance => {
    const pokemon = state.pokemon.get(id);
    if (!pokemon) {
      throw new Error(`${id} is not on the board`);
    }
    return pokemon;
  };
  return {
    engine,
    state,
    events: result.events,
    /** What the preview promised on the foe, just before the move. */
    forecast,
    caster: get("caster"),
    foe: get("foe"),
    ally: () => get("ally"),
  };
}

export type PlayedMove = ReturnType<typeof playMove>;

export function volatile(type: StatusType, remainingTurns = -1) {
  return { volatileStatuses: [{ type, remainingTurns }] };
}

export function eventTypes(events: readonly BattleEvent[]): string[] {
  return events.map((event) => event.type);
}

/** End turns until `pokemonId` plays again, and list who played in between. */
export function endTurnsUntil(
  battle: Pick<PlayedMove, "engine" | "state">,
  pokemonId: string,
): string[] {
  const actors: string[] = [];
  for (let turn = 0; turn < 30; turn++) {
    const activeId = battle.state.activePokemonId;
    if (turn > 0) {
      if (activeId === pokemonId) {
        return actors;
      }
      actors.push(activeId);
    }
    const active = battle.state.pokemon.get(activeId);
    if (!active) {
      throw new Error("no active mon");
    }
    endActiveTurn(battle.engine, active.orientation);
  }
  throw new Error(`${pokemonId} never plays again`);
}

export function selectableMoves(
  battle: Pick<PlayedMove, "engine">,
  playerId: PlayerId = PlayerId.Player1,
): Set<string> {
  const ids = new Set<string>();
  for (const action of battle.engine.getLegalActions(playerId)) {
    if (action.kind === ActionKind.UseMove) {
      ids.add(action.moveId);
    }
  }
  return ids;
}

/** What the foe took, once checked against the forecast. */
export function foreseenDamage({ events, forecast }: PlayedMove): number {
  const dealt = damageTo(events, "foe");
  if (forecast === null || dealt < forecast.min || dealt > forecast.max) {
    throw new Error(`${dealt} is not the damage foreseen: ${forecast?.min} to ${forecast?.max}`);
  }
  return dealt;
}
