import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { CASTER_TILE, setupMove } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { TileState } from "../types/tile-state";

const NORTH = { x: CASTER_TILE.x, y: CASTER_TILE.y - 1 };
const SOUTH = { x: CASTER_TILE.x, y: CASTER_TILE.y + 1 };

beforeEach(() => {
  // Confused, then one tile to the north, wherever the player aimed.
  vi.spyOn(Math, "random").mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function stagger(change: (north: TileState, state: BattleState) => void) {
  const { engine, state } = setupMove("tackle", {
    caster: { volatileStatuses: [{ type: StatusType.Confused, remainingTurns: 3 }] },
  });
  const north = state.grid[NORTH.y]?.[NORTH.x];
  const caster = state.pokemon.get("caster");
  if (!north || !caster) {
    throw new Error("the board is too small");
  }
  change(north, state);
  const { success } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.Move,
    pokemonId: "caster",
    path: [SOUTH],
  });
  expect(success).toBe(true);
  return caster;
}

it("staggers one tile at random", () => {
  expect(stagger(() => undefined).position).toEqual(NORTH);
});

it.each([
  ["a wall", 1, 3],
  ["a cliff", 3, 1],
])("is stopped by %s", (_label, here, there) => {
  const caster = stagger((north, state) => {
    for (const tile of state.grid.flat()) {
      tile.height = here;
    }
    north.height = there;
  });

  expect(caster.position).toEqual(CASTER_TILE);
});

it("is burned by the magma it staggers into", () => {
  const caster = stagger((north) => {
    north.terrain = TerrainType.Magma;
  });

  expect(caster.position).toEqual(NORTH);
  expect(caster.statusEffects.map((status) => status.type)).toEqual([StatusType.Burned]);
});

it("sets off the traps it staggers into", () => {
  const caster = stagger((_north, state) => {
    state.entryHazards = [{ kind: EntryHazardKind.Spikes, tile: NORTH, layers: 1 }];
  });

  expect(caster.position).toEqual(NORTH);
  expect(caster.currentHp).toBeLessThan(caster.maxHp);
});
