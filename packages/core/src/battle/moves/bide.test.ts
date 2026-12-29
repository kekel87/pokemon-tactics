import { typeChart } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { ChargeReaction } from "../../enums/charge-reaction";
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
  ZERO_STAT_STAGES,
} from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { tickFutureSightStrikesForCaster } from "../future-sight-system";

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

  it("is announced as neutral, whatever its target's type", () => {
    for (const type of [PokemonType.Rock, PokemonType.Ghost]) {
      const { engine } = setupMove("bide", {
        caster: readyToStrike(),
        foe: { typeOverride: [type] },
      });
      expect(engine.previewMove("caster", "bide", "foe")?.damage).toMatchObject({
        max: 100,
        effectiveness: 1,
      });
    }
  });

  it("strikes everyone alike, Ghosts included, whatever the stages", () => {
    const stages = (stage: number) => ({
      statStages: { ...ZERO_STAT_STAGES, attack: -stage, defense: stage, evasion: stage },
    });
    const { events } = playMove("bide", {
      caster: { ...readyToStrike(), ...stages(6) },
      foe: { typeOverride: [PokemonType.Ghost], ...stages(6) },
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

  it("is given up when its user falls asleep, before its turn is over", () => {
    const battle = playMove("bide", { at: CASTER_TILE });
    const told: string[] = [];
    for (const type of [BattleEventType.MoveCancelled, BattleEventType.TurnEnded] as const) {
      battle.engine.on(type, (event) => {
        if ("pokemonId" in event && event.pokemonId === "caster") {
          told.push(event.type);
        }
      });
    }
    battle.caster.statusEffects = [{ type: StatusType.Asleep, remainingTurns: 2 }];
    endTurnsUntil(battle, "caster");

    expect(battle.caster.chargingMove).toBeUndefined();
    // The turn it used Patience, then the one it sleeps through.
    expect(told.slice(0, 3)).toEqual([
      BattleEventType.TurnEnded,
      BattleEventType.MoveCancelled,
      BattleEventType.TurnEnded,
    ]);
  });

  it("is not hurried by Herbe Pouvoir", () => {
    const { caster } = playMove("bide", { at: CASTER_TILE, caster: { heldItemId: "power-herb" } });

    expect(caster.heldItemId).toBe("power-herb");
    expect(caster.chargingMove?.stored?.turnsLeft).toBe(1);
  });

  it("leaves the trap of Carapiège alone when struck", () => {
    const { events, foe } = playMove("tackle", {
      foe: {
        chargingMove: {
          moveId: "bide",
          reaction: ChargeReaction.Bide,
          stored: { turnsLeft: 1, damage: 0 },
        },
      },
    });

    expect(foe.chargingMove?.stored?.damage).toBeGreaterThan(0);
    expect(eventTypes(events)).not.toContain(BattleEventType.ShellTrapArmed);
    expect(foe.shellTrapArmed).toBeUndefined();
  });

  it("counts what Prescience took, for whoever sent it", () => {
    const battle = setupMove("tackle", {
      foe: { chargingMove: { moveId: "bide", stored: { turnsLeft: 1, damage: 0 } } },
    });
    const [landing] = tickFutureSightStrikesForCaster(
      Object.assign(battle.state, {
        pendingStrikes: [
          {
            casterId: "caster",
            centerPosition: FOE_TILE,
            radius: 0,
            turnsRemaining: 1,
            frozenOffense: {
              level: 50,
              specialAttack: 100,
              power: 120,
              moveType: PokemonType.Psychic,
              stabMultiplier: 1,
            },
          },
        ],
      }),
      "caster",
      { typeChart: typeChart, pokemonTypesMap: new Map(), random: () => 0.3 },
    );
    const damage = landing?.hits[0]?.damage;

    expect(damage).toBeGreaterThan(0);
    expect(battle.state.pokemon.get("foe")?.chargingMove?.stored).toMatchObject({
      damage,
      attackerId: "caster",
    });
  });
});
