import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { endActiveTurn, eventTypes, setupMove, volatile } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { Position } from "../types/position";

afterEach(() => {
  vi.restoreAllMocks();
});

type Battle = ReturnType<typeof setupMove>;

function useMove({ engine }: Battle, moveId: string, targetPosition: Position) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition,
  });
}

function tileOf({ state }: Battle, { x, y }: Position) {
  const tile = state.grid[y]?.[x];
  if (!tile) {
    throw new Error(`no tile at ${x},${y}`);
  }
  return tile;
}

describe("a dash that knocks out its own user", () => {
  it("ends the battle against a wall, without hitting anyone", () => {
    const battle = setupMove("quick-attack", {
      caster: { currentHp: 1 },
      foe: { position: { x: 2, y: 4 } },
    });
    tileOf(battle, { x: 4, y: 2 }).height = 3;

    const { events } = useMove(battle, "quick-attack", { x: 4, y: 2 });

    expect(eventTypes(events)).toContain(BattleEventType.WallImpactDealt);
    expect(eventTypes(events)).toContain(BattleEventType.PokemonEliminated);
    expect(events).toContainEqual({
      type: BattleEventType.BattleEnded,
      winnerId: PlayerId.Player2,
    });
  });
});

describe("a dash down a step and into a wall", () => {
  it("announces the faint of its user once", () => {
    const battle = setupMove("quick-attack", {
      caster: { currentHp: 1 },
      foe: { position: { x: 2, y: 4 } },
    });
    tileOf(battle, { x: 2, y: 2 }).height = 2;
    tileOf(battle, { x: 4, y: 2 }).height = 3;

    const { events } = useMove(battle, "quick-attack", { x: 4, y: 2 });

    expect(events.filter((event) => event.type === BattleEventType.PokemonKo)).toHaveLength(1);
  });
});

describe("Lien du Destin among several victims", () => {
  it.each([
    ["first", { x: 3, y: 2 }, { x: 2, y: 1 }],
    ["last", { x: 2, y: 1 }, { x: 3, y: 2 }],
  ])("is a draw when its holder falls %s", (_order, holderTile, otherTile) => {
    const battle = setupMove("boomburst", {
      foe: { position: holderTile, currentHp: 1, ...volatile(StatusType.DestinyBond) },
      ally: { playerId: PlayerId.Player2, position: otherTile, currentHp: 1 },
    });

    const { events } = useMove(battle, "boomburst", { x: 2, y: 2 });

    expect(events).toContainEqual({ type: BattleEventType.BattleEnded, winnerId: null });
  });
});

describe("a push towards deep water", () => {
  const pushed = (swimmerHp: number) => {
    const battle = setupMove("dragon-tail", {
      ally: {
        playerId: PlayerId.Player2,
        definitionId: "squirtle",
        position: { x: 4, y: 2 },
        currentHp: swimmerHp,
      },
    });
    tileOf(battle, { x: 4, y: 2 }).terrain = TerrainType.DeepWater;
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    useMove(battle, "dragon-tail", { x: 3, y: 2 });
    return battle;
  };

  it("is stopped by a mon swimming there", () => {
    const battle = pushed(100);

    expect(battle.state.pokemon.get("foe")?.position).toEqual({ x: 3, y: 2 });
    expect(tileOf(battle, { x: 4, y: 2 }).occupantId).toBe("ally");
  });

  it("drowns its victim when only a fainted mon lies there", () => {
    expect(pushed(0).state.pokemon.get("foe")?.currentHp).toBe(0);
  });
});

describe("Vol Magnétik wearing off over lava", () => {
  it("passes the turn on when the fall is fatal", () => {
    const battle = setupMove("tackle", {
      foe: { magnetRiseTurns: 1, currentHp: 1 },
      ally: { playerId: PlayerId.Player2 },
    });
    tileOf(battle, { x: 3, y: 2 }).terrain = TerrainType.Magma;

    for (let turn = 0; turn < 6 && battle.state.pokemon.get("foe")?.currentHp !== 0; turn++) {
      endActiveTurn(battle.engine);
    }

    expect(battle.state.pokemon.get("foe")?.currentHp).toBe(0);
    expect(battle.state.activePokemonId).not.toBe("foe");
  });
});

describe("Boue Noire", () => {
  it("announces the faint of its holder once", () => {
    const battle = setupMove("tackle", {
      caster: { currentHp: 1, heldItemId: HeldItemId.BlackSludge },
    });
    const faints: BattleEvent[] = [];
    battle.engine.on(BattleEventType.PokemonKo, (event) => faints.push(event));
    endActiveTurn(battle.engine);

    expect(faints).toHaveLength(1);
  });
});

describe("a confused mon aiming at random", () => {
  const confusedInCorner = () => {
    // The lowest roll triggers the confusion, then picks the first direction available.
    vi.spyOn(Math, "random").mockReturnValue(0);
    return setupMove("slash", {
      caster: { position: { x: 0, y: 0 }, ...volatile(StatusType.Confused, 3) },
    });
  };

  it("never aims off the map", () => {
    const { success, events } = useMove(confusedInCorner(), "slash", { x: 1, y: 0 });

    expect(eventTypes(events)).toContain(BattleEventType.ConfusionRedirected);
    expect(success).toBe(true);
  });

  it("does not dash at an ally behind a wall", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const battle = setupMove("quick-attack", {
      caster: { position: { x: 0, y: 2 }, ...volatile(StatusType.Confused, 3) },
      foe: { position: { x: 0, y: 3 } },
      ally: { position: { x: 2, y: 2 } },
    });
    tileOf(battle, { x: 1, y: 2 }).height = 0;
    tileOf(battle, { x: 2, y: 2 }).height = 3;

    const { events } = useMove(battle, "quick-attack", { x: 0, y: 3 });

    expect(eventTypes(events)).toContain(BattleEventType.ConfusionFailed);
    expect(battle.state.pokemon.get("caster")?.position).toEqual({ x: 0, y: 2 });
  });
});
