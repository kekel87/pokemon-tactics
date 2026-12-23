import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { TargetingKind } from "../enums/targeting-kind";
import { TerrainType } from "../enums/terrain-type";
import { resolveBlastImpactTile } from "../grid/targeting";
import {
  buildMoveTestEngine,
  buildRandomBattle,
  MockBattle,
  MockPokemon,
  pickRandomPlay,
} from "../testing";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { isSamePosition } from "../utils/is-same-position";
import { createPrng } from "../utils/prng";
import type { BattleEngine } from "./BattleEngine";
import { postFieldTerrain } from "./field-terrain-system";

/** What `canHitFrom` promises from a tile must be what the mon can aim at once it stands there. */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
const MAX_ACTIONS = 150;

/** Does a wall stop every blast that touches `foe` before the tile it aims at? */
function wallStopsEveryHit(
  engine: BattleEngine,
  attacker: PokemonInstance,
  move: MoveDefinition,
  aims: Position[],
  foe: Position,
): boolean {
  return aims
    .filter((aim) =>
      engine.tilesHitBy(attacker.id, move.id, aim).some((tile) => isSamePosition(tile, foe)),
    )
    .every(
      (aim) => resolveBlastImpactTile(attacker.position, aim, engine.getGrid(), move) !== null,
    );
}

describe("canHitFrom", () => {
  it.each(SEEDS)(
    "tells who can be hit before moving there (seed %i)",
    (seed) => {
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
                canHit: engine.canHitFrom({ ...active, position: destination }, moveId, foe),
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
          // The first turn of Vol aims at oneself.
          if (aims.length === 0 || !move?.power || move.twoTurnCharge === true) {
            continue;
          }
          const isHit = aims.some((aim) =>
            engine.tilesHitBy(active.id, moveId, aim).some((tile) => isSamePosition(tile, foe)),
          );
          // `aimsToward` leaves one shot out: a blast aimed past the foe that a wall stops next to it.
          const isBlast = move.targeting.kind === TargetingKind.Blast;
          if (isBlast && !canHit && isHit && wallStopsEveryHit(engine, active, move, aims, foe)) {
            continue;
          }
          expect(canHit, `${moveId} from ${JSON.stringify(destination)} on ${foe.id}`).toBe(isHit);
          compared++;
        }
      }

      expect(compared).toBeGreaterThan(0);
    },
    30_000,
  );

  const HOME = { x: 0, y: 4 };
  const promise = (
    moveId: string,
    at: Position,
    foe: Position,
    prepare?: (s: BattleState) => void,
  ) => {
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player1,
      position: HOME,
      moveIds: [moveId],
    });
    const target = MockPokemon.fresh(MockPokemon.base, {
      id: "target",
      playerId: PlayerId.Player2,
      position: foe,
    });
    const { engine, state } = buildMoveTestEngine([attacker, target], { gridSize: 10 });
    prepare?.(state);
    const canHit = engine.canHitFrom({ ...attacker, position: at }, moveId, target);
    expect(engine.getGrid().getOccupant(HOME)).toBe("attacker");
    expect(engine.getGrid().getOccupant(at)).toBeNull();
    return canHit;
  };

  it("reads the field terrain under the destination, not under the attacker", () => {
    const foe = { x: 7, y: 4 };
    const grassAt = (position: Position) => (state: BattleState) => {
      postFieldTerrain(
        state,
        MockPokemon.fresh(MockPokemon.base, { position }),
        FieldTerrain.Grassy,
      );
    };
    expect(promise("grassy-glide", { x: 4, y: 4 }, foe, grassAt({ x: 4, y: 4 }))).toBe(true);
    expect(promise("grassy-glide", { x: 4, y: 4 }, foe, grassAt({ x: 0, y: 0 }))).toBe(false);
  });

  it("lets the attacker land on the tile it leaves", () => {
    const surrounded = { x: 0, y: 5 };
    const standOn = (state: BattleState) => {
      for (const { x, y } of [
        { x: 1, y: 5 },
        { x: 0, y: 6 },
      ]) {
        MockBattle.setTile(state, x, y, { terrain: TerrainType.Lava });
      }
    };
    expect(promise("dragon-ascent", { x: 2, y: 4 }, surrounded, standOn)).toBe(true);
  });

  it("promises Change Éclair no reach from high ground", () => {
    const raise = (state: BattleState) => {
      MockBattle.setTile(state, 4, 4, { height: 3 });
    };
    expect(promise("volt-switch", { x: 4, y: 4 }, { x: 6, y: 4 }, raise)).toBe(true);
    expect(promise("volt-switch", { x: 4, y: 4 }, { x: 7, y: 4 }, raise)).toBe(false);
  });
});
