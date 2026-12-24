import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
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
  type PlayedMove,
  playMove,
  selectableMoves,
  setupMove,
} from "../../testing";
import { Arrival } from "../../types/arrival";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { Position } from "../../types/position";
import { CT_SLOWEST_MOVE } from "../ct-costs";
import {
  isAssistCallable,
  isMetronomeCallable,
  isSleepTalkCallable,
} from "../move-copy/callable-moves";
import { computeMovement } from "../stat-modifier";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "revival-blessing";
const fainted = { currentHp: 0 };

type Battle = ReturnType<typeof setupMove>;

function aims(battle: Battle): Position[] {
  return battle.engine
    .getLegalActions(PlayerId.Player1)
    .flatMap((action) =>
      action.kind === ActionKind.UseMove && action.moveId === MOVE ? [action.targetPosition] : [],
    );
}

function cast(battle: Pick<PlayedMove, "engine">, targetPosition: Position, pokemonId = "caster") {
  return battle.engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId,
    moveId: MOVE,
    targetPosition,
  });
}

function strike(battle: Pick<PlayedMove, "engine">, targetPosition: Position): boolean {
  return battle.engine.submitAction(PlayerId.Player2, {
    kind: ActionKind.UseMove,
    pokemonId: "foe",
    moveId: "tackle",
    targetPosition,
  }).success;
}

/** An ally that really falls to a blow, next to the foe. */
function fellAlly(ally: Partial<PokemonInstance> = {}): Battle {
  const battle = setupMove(MOVE, {
    ally: { currentHp: 1, moveIds: ["tackle"], ...ally },
    foe: { position: { x: 3, y: 3 }, moveIds: ["tackle"] },
  });
  endTurnsUntil(battle, "foe");
  expect(strike(battle, ALLY_TILE)).toBe(true);
  expect(battle.state.pokemon.get("ally")?.currentHp).toBe(0);
  return battle;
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

  it("gives an ally felled in battle its turns and its place back", () => {
    const battle = fellAlly();
    endTurnsUntil(battle, "caster");
    // A body gets no turn: a whole round goes by without it.
    expect(endTurnsUntil(battle, "caster")).toEqual(["foe"]);
    expect(cast(battle, ALLY_TILE).success).toBe(true);
    expect(battle.engine.getGrid().getOccupant(ALLY_TILE)).toBe("ally");
    expect(endTurnsUntil(battle, "caster")).toContain("ally");
  });

  it("raises an ally as good as new, whatever it went through", () => {
    const battle = fellAlly({
      timesHit: 3,
      recharging: true,
      hasFreshStatBoost: true,
      rolloutStreak: 3,
      metronomeStreak: 4,
      lastEndureAtAction: 2,
      lastUsedMoveId: "rollout",
      usedMoveIds: ["rollout"],
      lastMoveFailed: true,
      abilityTurnCounter: 3,
      statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }],
      statStages: { ...MockPokemon.base.statStages, [StatName.Speed]: 2 },
    });
    const fresh = setupMove(MOVE, { ally: { currentHp: 200, moveIds: ["tackle"] } });
    endTurnsUntil(battle, "caster");
    expect(cast(battle, ALLY_TILE).success).toBe(true);
    const raised = battle.state.pokemon.get("ally");
    const expected = fresh.state.pokemon.get("ally");
    // Poing de Colère counts the blows of the whole battle.
    expect(raised).toEqual({
      ...expected,
      timesHit: 4,
      arrival: Arrival.Fresh,
      hasFreshStatBoost: undefined,
      derivedStats: { ...expected?.derivedStats, movement: raised?.derivedStats.movement },
    });
    expect(raised?.derivedStats.movement).toBe(
      computeMovement(MockPokemon.base.baseStats.speed, 0),
    );
  });

  it("frees the holder of a Choice item once it is spent", () => {
    const battle = playMove(MOVE, {
      at: ALLY_TILE,
      ally: fainted,
      caster: { moveIds: [MOVE, "tackle"], heldItemId: HeldItemId.ChoiceBand },
    });
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(["tackle"]));
  });

  it("works once per battle, and is greyed out afterwards", () => {
    const battle = playMove(MOVE, { at: ALLY_TILE, ally: fainted });
    battle.ally().currentHp = 0;
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).not.toContain(MOVE);
    expect(cast(battle, ALLY_TILE).success).toBe(false);
  });

  it("only aims at a fainted ally right next to its user", () => {
    expect(aims(setupMove(MOVE, { ally: fainted }))).toEqual([ALLY_TILE]);
    expect(aims(setupMove(MOVE, { ally: { ...fainted, position: { x: 2, y: 4 } } }))).toEqual([]);
    expect(aims(setupMove(MOVE, { ally: { ...fainted, position: { x: 3, y: 3 } } }))).toEqual([]);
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
    const battle = playMove(MOVE, {
      at: ALLY_TILE,
      ally: { ...fainted, moveIds: [MOVE] },
      foe: { moveIds: ["tackle"] },
    });
    battle.caster.currentHp = 1;
    endTurnsUntil(battle, "foe");
    expect(strike(battle, CASTER_TILE)).toBe(true);
    expect(battle.caster.currentHp).toBe(0);

    endTurnsUntil(battle, "ally");
    expect(cast(battle, CASTER_TILE, "ally").success).toBe(true);
    expect(battle.caster.currentHp).toBe(200);
    battle.ally().currentHp = 0;
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).not.toContain(MOVE);
    expect(cast(battle, ALLY_TILE).success).toBe(false);
  });

  it.each([isMetronomeCallable, isAssistCallable, isSleepTalkCallable])(
    "is never drawn by a move that calls another (%o)",
    (isCallable) => {
      const move = loadData().moves.find(({ id }) => id === MOVE);
      expect(move && isCallable(move)).toBe(false);
    },
  );

  it("makes its user wait twice as long as the slowest move, as the timeline tells", () => {
    const moveIds = [MOVE, "hyper-beam"];
    const { engine } = setupMove(MOVE, { ally: fainted, caster: { moveIds } });
    const turnsBeforeNext = (moveId: string) =>
      engine.predictCtTimeline(10, moveId).findIndex(({ pokemonId }) => pokemonId === "caster");

    expect(engine.previewMoveCtCost(MOVE).total).toBe(CT_SLOWEST_MOVE * 2);
    expect(engine.previewMoveCtCost("hyper-beam").total).toBe(CT_SLOWEST_MOVE);
    expect(turnsBeforeNext(MOVE)).toBeGreaterThan(turnsBeforeNext("hyper-beam"));

    const beforeCast = engine.predictCtTimeline(10, MOVE).map(({ pokemonId }) => pokemonId);
    const played = playMove(MOVE, { at: ALLY_TILE, ally: fainted, caster: { moveIds } });
    const waited = endTurnsUntil(played, "caster").filter((id) => id === "foe").length;
    expect(waited).toBeGreaterThanOrEqual(beforeCast.indexOf("caster"));
  });

  it("ignores the guard of a foe nearby", () => {
    const battle = playMove(MOVE, {
      at: ALLY_TILE,
      ally: fainted,
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });
    expect(battle.ally().currentHp).toBe(200);
  });
});
