import { describe, expect, it } from "vitest";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { TerrainType } from "../enums/terrain-type";
import { Grid } from "../grid/Grid";
import { MockBattle, MockPokemon } from "../testing";
import type { BattleState } from "../types/battle-state";
import { ejectToSpawn } from "./forced-teleport";

const NORMAL_TYPES = [PokemonType.Normal];
const FAR_THREAT = { x: 4, y: 4 };

function gridOf(state: BattleState): Grid {
  return new Grid(state.grid[0]?.length ?? 0, state.grid.length, state.grid);
}

/** A holder whose own spawn tile is taken, with one teammate per extra spawn tile. */
function awayFromHome(tiles: { x: number; y: number }[]) {
  const holder = MockPokemon.fresh(MockPokemon.squirtle, {
    id: "holder",
    position: { x: 3, y: 3 },
  });
  const teammates = tiles.map((spawnPosition, index) =>
    MockPokemon.fresh(MockPokemon.squirtle, {
      id: `ally-${index}`,
      position: { x: 5, y: index },
      spawnPosition,
    }),
  );
  const state = MockBattle.stateFrom([holder, ...teammates]);
  return { holder, state, grid: gridOf(state) };
}

describe("ejectToSpawn", () => {
  it("teleports the mon back to its own free spawn tile", () => {
    const holder = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "holder",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      spawnPosition: { x: 0, y: 0 },
    });
    const state = MockBattle.stateFrom([holder]);
    const grid = gridOf(state);

    const event = ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(event).not.toBeNull();
    expect(holder.position).toEqual({ x: 0, y: 0 });
    expect(grid.getOccupant({ x: 0, y: 0 })).toBe("holder");
    expect(grid.getOccupant({ x: 3, y: 3 })).toBeNull();
  });

  it("falls back to a teammate's spawn tile when its own is occupied", () => {
    const ally = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "ally",
      playerId: PlayerId.Player1,
      position: { x: 0, y: 0 },
      spawnPosition: { x: 1, y: 0 },
    });
    const holder = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "holder",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      spawnPosition: { x: 0, y: 0 },
    });
    const state = MockBattle.stateFrom([holder, ally]);
    const grid = gridOf(state);

    const event = ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(event).not.toBeNull();
    expect(holder.position).toEqual({ x: 1, y: 0 });
  });

  it("returns null and stays put when the only spawn tile is the current one", () => {
    const holder = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "holder",
      playerId: PlayerId.Player1,
      position: { x: 0, y: 0 },
      spawnPosition: { x: 0, y: 0 },
    });
    const state = MockBattle.stateFrom([holder]);
    const grid = gridOf(state);

    const event = ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(event).toBeNull();
    expect(holder.position).toEqual({ x: 0, y: 0 });
  });

  it("skips a spawn tile sitting on lethal terrain", () => {
    const holder = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "holder",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      spawnPosition: { x: 0, y: 0 },
    });
    const state = MockBattle.stateFrom([holder]);
    MockBattle.setTile(state, 0, 0, { terrain: TerrainType.Lava });
    const grid = gridOf(state);

    const event = ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(event).toBeNull();
    expect(holder.position).toEqual({ x: 3, y: 3 });
  });

  it("skips a spawn tile carrying an entry hazard", () => {
    const holder = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "holder",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      spawnPosition: { x: 0, y: 0 },
    });
    const state = MockBattle.stateFrom([holder]);
    state.entryHazards.push({ kind: EntryHazardKind.Spikes, tile: { x: 0, y: 0 }, layers: 1 });
    const grid = gridOf(state);

    const event = ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(event).toBeNull();
    expect(holder.position).toEqual({ x: 3, y: 3 });
  });

  it("picks the team spawn tile farthest from the threat", () => {
    const { holder, state, grid } = awayFromHome([
      { x: 3, y: 0 },
      { x: 0, y: 0 },
      { x: 2, y: 2 },
    ]);

    ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(holder.position).toEqual({ x: 0, y: 0 });
  });

  it.each([
    [
      "column",
      [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    ],
    [
      "row",
      [
        { x: 0, y: 1 },
        { x: 1, y: 0 },
      ],
    ],
  ])("breaks a distance tie by the lowest %s, whatever the team order", (_order, tiles) => {
    const { holder, state, grid } = awayFromHome(tiles);

    ejectToSpawn(state, grid, holder, NORMAL_TYPES, FAR_THREAT);

    expect(holder.position).toEqual({ x: 0, y: 1 });
  });

  it("never sends a mon to the other team's spawn zone", () => {
    const foe = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "foe",
      playerId: PlayerId.Player2,
      position: { x: 4, y: 4 },
      spawnPosition: { x: 5, y: 5 },
    });
    const holder = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "holder",
      position: { x: 3, y: 3 },
    });
    const state = MockBattle.stateFrom([holder, foe]);

    const event = ejectToSpawn(state, gridOf(state), holder, NORMAL_TYPES, FAR_THREAT);

    expect(event).toBeNull();
  });

  it("lets a flying mon come home over lava", () => {
    const holder = MockPokemon.fresh(MockPokemon.pidgey, {
      id: "holder",
      position: { x: 3, y: 3 },
      spawnPosition: { x: 0, y: 0 },
    });
    const state = MockBattle.stateFrom([holder]);
    MockBattle.setTile(state, 0, 0, { terrain: TerrainType.Lava });

    ejectToSpawn(state, gridOf(state), holder, [PokemonType.Flying], FAR_THREAT);

    expect(holder.position).toEqual({ x: 0, y: 0 });
  });
});
