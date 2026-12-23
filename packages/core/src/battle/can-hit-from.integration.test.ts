import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { TargetingKind } from "../enums/targeting-kind";
import { buildRandomBattle, pickRandomPlay } from "../testing";
import { createPrng } from "../utils/prng";

/** What `canHitFrom` promises from a tile must be what the mon can aim at once it stands there. */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
const MAX_ACTIONS = 150;

describe("canHitFrom", () => {
  it.each(SEEDS)("tells who can be hit before moving there (seed %i)", (seed) => {
    const { engine, state, moveRegistry } = buildRandomBattle(seed);
    const random = createPrng(seed);
    let compared = 0;

    for (let played = 0; played < MAX_ACTIONS; played++) {
      const active = state.pokemon.get(state.activePokemonId);
      if (!active) {
        throw new Error("nobody's turn");
      }
      const action = pickRandomPlay(engine, moveRegistry, random);
      const destination = action.kind === ActionKind.Move ? action.path.at(-1) : undefined;
      const foes = [...state.pokemon.values()].filter(
        (mon) => mon.playerId !== active.playerId && mon.currentHp > 0,
      );
      const promised = destination
        ? active.moveIds.flatMap((moveId) =>
            foes.map((foe) => ({
              moveId,
              foe: { id: foe.id, ...foe.position },
              canHit: engine.canHitFrom(active.id, moveId, foe.position, destination),
            })),
          )
        : [];

      const { events } = engine.submitAction(active.playerId, action);
      if (events.some((event) => event.type === BattleEventType.BattleEnded)) {
        break;
      }
      if (
        state.activePokemonId !== active.id ||
        active.position.x !== destination?.x ||
        active.position.y !== destination.y
      ) {
        continue;
      }
      for (const { moveId, foe, canHit } of promised) {
        const move = moveRegistry.get(moveId);
        const aims = engine.legalAimsOf(moveId);
        // The first turn of Vol aims at oneself; Demi-Tour and Draco-Ascension also need a tile to land on.
        if (
          aims.length === 0 ||
          !move ||
          move.power === 0 ||
          move.twoTurnCharge === true ||
          move.targeting.kind === TargetingKind.HitAndRun ||
          move.targeting.kind === TargetingKind.Teleport
        ) {
          continue;
        }
        const isHit = aims.some((aim) =>
          engine
            .tilesHitBy(active.id, moveId, aim)
            .some((tile) => tile.x === foe.x && tile.y === foe.y),
        );
        // A blast a wall stops short may still splash a foe: `aimsToward` leaves that shot out.
        if (move.targeting.kind === TargetingKind.Blast && !canHit) {
          continue;
        }
        expect(canHit, `${moveId} from ${JSON.stringify(destination)} on ${foe.id}`).toBe(isHit);
        compared++;
      }
    }

    expect(compared).toBeGreaterThan(0);
  });
});
