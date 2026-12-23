import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { TerrainType } from "../../enums/terrain-type";
import {
  ALLY_TILE,
  CASTER_TILE,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  MockPokemon,
  playMove,
  selectableMoves,
  setupMove,
} from "../../testing";
import type { Position } from "../../types/position";
import {
  isAssistCallable,
  isMetronomeCallable,
  isSleepTalkCallable,
} from "../move-copy/callable-moves";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "revival-blessing";
const fainted = { currentHp: 0 };

function aims(battle: ReturnType<typeof setupMove>): Position[] {
  return battle.engine
    .getLegalActions(PlayerId.Player1)
    .flatMap((action) =>
      action.kind === ActionKind.UseMove && action.moveId === MOVE ? [action.targetPosition] : [],
    );
}

function cast(battle: ReturnType<typeof setupMove>, targetPosition: Position) {
  return battle.engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: MOVE,
    targetPosition,
  });
}

describe("Second Souffle (revival-blessing)", () => {
  it("raises a fainted ally with half its HP, clean of everything, at no cost", () => {
    const battle = playMove(MOVE, {
      at: ALLY_TILE,
      ally: {
        ...fainted,
        statusEffects: [{ type: StatusType.Burned, remainingTurns: null }],
        statStages: { ...MockPokemon.base.statStages, [StatName.Attack]: -3 },
      },
    });
    const ally = battle.ally();
    expect(ally.currentHp).toBe(200);
    expect(ally.statusEffects).toEqual([]);
    expect(ally.statStages[StatName.Attack]).toBe(0);
    expect(battle.caster.currentHp).toBe(400);
    expect(eventTypes(battle.events)).toContain(BattleEventType.PokemonRevived);
  });

  it("gives the raised ally its turns and its place back", () => {
    const battle = playMove(MOVE, { at: ALLY_TILE, ally: fainted });
    expect(battle.engine.getGrid().getOccupant(ALLY_TILE)).toBe("ally");
    endTurnsUntil(battle, "ally");
    expect(battle.state.activePokemonId).toBe("ally");
  });

  it("works once per battle, and is greyed out afterwards", () => {
    const battle = playMove(MOVE, { at: ALLY_TILE, ally: fainted });
    battle.ally().currentHp = 0;
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).not.toContain(MOVE);
    expect(cast(battle, ALLY_TILE).success).toBe(false);
  });

  it("only aims at a fainted ally within three tiles", () => {
    expect(aims(setupMove(MOVE, { ally: fainted }))).toEqual([ALLY_TILE]);
    expect(aims(setupMove(MOVE, { ally: { ...fainted, position: { x: 2, y: 5 } } }))).toHaveLength(
      1,
    );
    expect(aims(setupMove(MOVE, { ally: { ...fainted, position: { x: 5, y: 5 } } }))).toEqual([]);
    expect(aims(setupMove(MOVE, { ally: { currentHp: 10 } }))).toEqual([]);
  });

  it.each([
    ["a foe", FOE_TILE],
    ["an empty tile", { x: 1, y: 2 }],
    ["itself", CASTER_TILE],
  ])("refuses %s without spending its turn", (_reason, tile) => {
    const battle = setupMove(MOVE, { ally: fainted });
    expect(cast(battle, tile).success).toBe(false);
    expect(battle.state.pokemon.get("caster")?.hasRevivedAlly).toBeUndefined();
  });

  it("can't raise an ally with somebody standing over it", () => {
    const battle = setupMove(MOVE, { ally: { ...fainted, position: FOE_TILE } });
    expect(aims(battle)).toEqual([]);
  });

  it("can't raise an ally where it would drown", () => {
    const battle = setupMove(MOVE, { ally: fainted });
    const tile = battle.state.grid[ALLY_TILE.y]?.[ALLY_TILE.x];
    if (!tile) {
      throw new Error("missing tile");
    }
    tile.terrain = TerrainType.DeepWater;
    expect(aims(battle)).toEqual([]);
  });

  it("stays spent if its user falls and is raised in turn", () => {
    const battle = playMove(MOVE, { at: ALLY_TILE, ally: fainted, foe: { moveIds: ["tackle"] } });
    battle.caster.currentHp = 1;
    endTurnsUntil(battle, "foe");
    battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "tackle",
      targetPosition: CASTER_TILE,
    });
    expect(battle.caster.currentHp).toBe(0);
    expect(battle.caster.hasRevivedAlly).toBe(true);
    expect(battle.ally().hasRevivedAlly).toBeUndefined();
  });

  it.each([isMetronomeCallable, isAssistCallable, isSleepTalkCallable])(
    "is never drawn by a move that calls another (%o)",
    (isCallable) => {
      const move = loadData().moves.find(({ id }) => id === MOVE);
      expect(move && isCallable(move)).toBe(false);
    },
  );

  it("ignores the guard of a foe nearby", () => {
    const battle = playMove(MOVE, {
      at: ALLY_TILE,
      ally: fainted,
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });
    expect(battle.ally().currentHp).toBe(200);
  });
});
