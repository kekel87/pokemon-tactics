import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { CASTER_TILE, setupMove } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";

const at = (x: number) => ({ x, y: CASTER_TILE.y });

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

interface DashBoard {
  ally?: number;
  foe: number;
  aim?: number;
  caster?: Partial<PokemonInstance>;
  change?: (state: BattleState) => void;
}

/** Éclair Fou (reach 3) along a row, the caster on its first tile. What each one lost, and where it ended. */
function dash({ ally, foe, aim = 3, caster, change }: DashBoard) {
  const { engine, state } = setupMove("wild-charge", {
    caster: { position: at(0), ...caster },
    foe: { position: at(foe) },
    ...(ally === undefined ? {} : { ally: { position: at(ally) } }),
  });
  change?.(state);
  const tiles = engine.tilesHitBy("caster", "wild-charge", at(aim));
  const { success, events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "wild-charge",
    targetPosition: at(aim),
  });
  expect(success).toBe(true);
  const isHurt = (id: string): boolean => {
    const mon = state.pokemon.get(id);
    return mon !== undefined && mon.currentHp < mon.maxHp;
  };
  return {
    tiles,
    landing: state.pokemon.get("caster")?.position,
    isFoeHurt: isHurt("foe"),
    isAllyHurt: isHurt("ally"),
    types: events.map((event) => event.type),
  };
}

const raise = (x: number, height: number) => (state: BattleState) => {
  const tile = state.grid[CASTER_TILE.y]?.[x];
  if (tile) {
    tile.height = height;
  }
};

const psychicZone = (x: number) => (state: BattleState) => {
  state.fieldTerrains = [
    {
      kind: FieldTerrain.Psychic,
      casterId: "foe",
      tiles: [at(x)],
      anchor: at(x),
      remainingTurns: 5,
    },
  ];
};

describe("a dash with an ally in the way", () => {
  it("runs past it and stops against the foe", () => {
    expect(dash({ ally: 1, foe: 3 })).toMatchObject({
      landing: at(2),
      isFoeHurt: true,
      isAllyHurt: false,
    });
  });

  it("runs past it to the end of its reach", () => {
    expect(dash({ ally: 1, foe: 5 }).landing).toEqual(at(3));
  });

  it("strikes it on the last tile, without stopping on it", () => {
    expect(dash({ ally: 3, foe: 5 })).toMatchObject({ landing: at(2), isAllyHurt: true });
  });

  it.each([
    ["a wall", raise(2, 2)],
    ["Champ Psychique", psychicZone(2)],
  ])("does not crash into %s behind it", (_label, change) => {
    const { landing, types } = dash({ ally: 1, foe: 5, change });

    expect(landing).toEqual(at(0));
    expect(types).not.toContain("wall_impact_dealt");
  });
});

it.each([
  ["a wall", raise(2, 2), "wall_impact_dealt"],
  ["Champ Psychique", psychicZone(2), "dash_blocked_by_psychic_terrain"],
])("a body does not shield from %s behind it", (_label, change, impact) => {
  const { types } = dash({
    foe: 1,
    change: (state) => {
      change(state);
      const foe = state.pokemon.get("foe");
      if (foe) {
        foe.currentHp = 0;
      }
    },
  });

  expect(types).toContain(impact);
});

it("an ally still shields from a wall when a body lies in between", () => {
  const { landing, types } = dash({
    ally: 1,
    foe: 2,
    change: (state) => {
      raise(3, 2)(state);
      const foe = state.pokemon.get("foe");
      if (foe) {
        foe.currentHp = 0;
      }
    },
  });

  expect(landing).toEqual(at(0));
  expect(types).not.toContain("wall_impact_dealt");
});

it.each([
  ["stops before a low obstacle", "machop", 1],
  ["flies over a low obstacle", "pidgeot", 3],
])("a dash %s", (_label, definitionId, end) => {
  const change = (state: BattleState): void => {
    const tile = state.grid[CASTER_TILE.y]?.[2];
    if (tile) {
      tile.terrain = TerrainType.Obstacle;
    }
  };
  const { landing, types } = dash({ foe: 5, caster: { definitionId }, change });

  expect(landing).toEqual(at(end));
  expect(types).not.toContain("wall_impact_dealt");
});

it("a dash closes in on the foe it strikes, however short its aim", () => {
  expect(dash({ foe: 3, aim: 1 })).toMatchObject({ landing: at(2), isFoeHurt: true });
});

it("a dash into the void stops on the aimed tile", () => {
  expect(dash({ foe: 5, aim: 1 }).landing).toEqual(at(1));
});

it("a dash thrown back by Champ Psychique strikes nobody", () => {
  const { landing, isFoeHurt, types } = dash({ foe: 3, change: psychicZone(2) });

  expect(landing).toEqual(at(1));
  expect(types).toContain("dash_blocked_by_psychic_terrain");
  expect(isFoeHurt).toBe(false);
});

it("a flyer strikes the foe on top of the wall it flies over", () => {
  const change = (state: BattleState): void => {
    raise(2, 2)(state);
    raise(3, 2)(state);
  };
  const caster = { definitionId: "pidgeot" };

  expect(dash({ foe: 3, caster, change })).toMatchObject({
    tiles: [at(3)],
    landing: at(2),
    isFoeHurt: true,
  });
});

it("a confused dash strikes the ally it is thrown at", () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const caster = { volatileStatuses: [{ type: StatusType.Confused, remainingTurns: 3 }] };
  const { landing, isAllyHurt, isFoeHurt } = dash({ ally: 2, foe: 3, caster });

  expect(landing).toEqual(at(1));
  expect(isAllyHurt).toBe(true);
  expect(isFoeHurt).toBe(false);
});

it.each([1, 2])("a dash strikes a foe resting on a low obstacle (tile %i)", (foe) => {
  const { landing, isFoeHurt } = dash({
    foe,
    change: (state) => {
      const tile = state.grid[CASTER_TILE.y]?.[foe];
      if (tile) {
        tile.terrain = TerrainType.Obstacle;
      }
    },
  });

  expect(isFoeHurt).toBe(true);
  expect(landing).toEqual(at(foe - 1));
});
