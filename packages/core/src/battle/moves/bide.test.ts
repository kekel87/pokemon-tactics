import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { MoveFailedReason } from "../../enums/move-failed-reason";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import {
  CASTER_TILE,
  damageTo,
  endTurnsUntil,
  eventTypes,
  FOE_TILE,
  type PlayedMove,
  playMove,
  setupMove,
} from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** A caster that has waited its two turns and took `damage` from the foe. */
function readyToStrike(damage = 50): Partial<PokemonInstance> {
  return {
    chargingMove: { moveId: "bide", stored: { turnsLeft: 0, damage, attackerId: "foe" } },
  };
}

function use(battle: Pick<PlayedMove, "engine">, pokemonId: string, moveId: string, at = FOE_TILE) {
  const playerId = pokemonId === "foe" ? PlayerId.Player2 : PlayerId.Player1;
  return battle.engine.submitAction(playerId, {
    kind: ActionKind.UseMove,
    pokemonId,
    moveId,
    targetPosition: at,
  });
}

describe("Patience (bide)", () => {
  it("waits two turns, then gives back twice what it took", () => {
    const battle = playMove("bide", { at: CASTER_TILE, foe: { moveIds: ["tackle"] } });
    expect(eventTypes(battle.events)).toEqual([BattleEventType.MoveCharging]);

    for (const turn of [1, 2]) {
      endTurnsUntil(battle, "foe");
      expect(use(battle, "foe", "tackle", CASTER_TILE).success).toBe(true);
      endTurnsUntil(battle, "caster");
      if (turn === 1) {
        const [only] = battle.engine
          .getLegalActions(PlayerId.Player1)
          .filter((action) => action.kind !== ActionKind.EndTurn);
        expect(only).toMatchObject({ moveId: "bide", targetPosition: CASTER_TILE });
        expect(eventTypes(use(battle, "caster", "bide", CASTER_TILE).events)).toEqual([
          BattleEventType.MoveCharging,
        ]);
      }
    }

    const taken = 400 - battle.caster.currentHp;
    expect(taken).toBeGreaterThan(0);
    expect(battle.engine.estimateDamage("caster", "bide", "foe")).toMatchObject({
      min: taken * 2,
      max: taken * 2,
    });
    expect(damageTo(use(battle, "caster", "bide").events, "foe")).toBe(taken * 2);
    expect(battle.caster.chargingMove).toBeUndefined();
  });

  it("strikes everyone alike, Ghosts included, whatever the stages", () => {
    const { events } = playMove("bide", {
      caster: readyToStrike(),
      foe: { typeOverride: [PokemonType.Ghost] },
    });

    expect(damageTo(events, "foe")).toBe(100);
  });

  it("stops at Abri", () => {
    const { foe } = playMove("bide", {
      caster: readyToStrike(),
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });

    expect(foe.currentHp).toBe(400);
  });

  it("fails with nothing to give back, or its aggressor gone or too far", () => {
    const unharmed: Partial<PokemonInstance> = {
      chargingMove: { moveId: "bide", stored: { turnsLeft: 0, damage: 0 } },
    };
    for (const board of [
      { caster: unharmed },
      { caster: readyToStrike(), foe: { currentHp: 0 } },
      { caster: readyToStrike(), foe: { position: { x: 5, y: 5 } } },
    ]) {
      const battle = playMove("bide", { ...board, at: CASTER_TILE });

      expect(battle.events).toContainEqual({
        type: BattleEventType.MoveFailed,
        attackerId: "caster",
        moveId: "bide",
        reason: MoveFailedReason.Bide,
      });
      expect(damageTo(battle.events, "foe")).toBe(0);
      expect(battle.caster.chargingMove).toBeUndefined();
    }
  });

  it("aims at nobody but its last aggressor", () => {
    const ally = { playerId: PlayerId.Player2, position: { x: 2, y: 1 } };
    const battle = setupMove("bide", { caster: readyToStrike(), ally });

    const aims = battle.engine
      .getLegalActions(PlayerId.Player1)
      .flatMap((action) => (action.kind === ActionKind.UseMove ? [action.targetPosition] : []));
    expect(aims).toEqual([FOE_TILE]);
    expect(use(battle, "caster", "bide", ally.position).success).toBe(false);
  });

  it("does not count what its Clone took", () => {
    const { foe } = playMove("tackle", {
      foe: {
        substituteHp: 200,
        chargingMove: { moveId: "bide", stored: { turnsLeft: 1, damage: 0 } },
      },
    });

    expect(foe.chargingMove?.stored?.damage).toBe(0);
  });

  it("is given up when its user falls asleep", () => {
    const battle = playMove("bide", { at: CASTER_TILE });
    battle.caster.statusEffects = [{ type: StatusType.Asleep, remainingTurns: 2 }];
    endTurnsUntil(battle, "caster");

    expect(battle.caster.chargingMove).toBeUndefined();
  });

  it("is not hurried by Herbe Pouvoir", () => {
    const { caster } = playMove("bide", { at: CASTER_TILE, caster: { heldItemId: "power-herb" } });

    expect(caster.heldItemId).toBe("power-herb");
    expect(caster.chargingMove?.stored?.turnsLeft).toBe(1);
  });
});
