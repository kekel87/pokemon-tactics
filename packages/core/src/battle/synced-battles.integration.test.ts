import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { buildRandomBattle, isCallMove, pickRandomPlay } from "../testing";
import type { Action } from "../types/action";
import type { PokemonInstance } from "../types/pokemon-instance";
import { createPrng } from "../utils/prng";
import type { BattleEngine } from "./BattleEngine";
import { runReplay } from "./replay-runner";
import { battleStateChecksum } from "./state-checksum";

/**
 * Two engines on the same battle, as online: one plays, the other only gets the accepted actions.
 * Every mon knows a move that plays another one, the hardest case: its player sees the called move
 * before aiming it, and may then change their mind.
 */
const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1);
const MAX_ACTIONS = 200;
const CALL_MOVES = ["metronome", "assist", "sleep-talk", "mirror-move", "copycat"];

function activeOf(engine: BattleEngine): PokemonInstance {
  const state = engine.getGameState("");
  const active = state.pokemon.get(state.activePokemonId);
  if (!active) {
    throw new Error("nobody's turn");
  }
  return active;
}

const isLegal = (engine: BattleEngine, played: Action): boolean =>
  engine
    .getLegalActions(activeOf(engine).playerId)
    .some((legal) =>
      legal.kind === ActionKind.UseMove && played.kind === ActionKind.UseMove
        ? legal.moveId === played.moveId &&
          legal.targetPosition.x === played.targetPosition.x &&
          legal.targetPosition.y === played.targetPosition.y
        : JSON.stringify(legal) === JSON.stringify(played),
    );

describe("synced battles", () => {
  it.each(SEEDS)("two peers and a replay agree to the end (seed %i)", (seed) => {
    const local = buildRandomBattle(seed, CALL_MOVES);
    const remote = buildRandomBattle(seed, CALL_MOVES);
    const random = createPrng(seed);

    for (let played = 0; played < MAX_ACTIONS; played++) {
      const { engine, state, moveRegistry } = local;
      let action = pickRandomPlay(engine, moveRegistry, random);
      if (isCallMove(action, moveRegistry)) {
        const others = [...state.pokemon.keys()].filter((id) => id !== action.pokemonId);
        const copied = others[Math.floor(random() * others.length)];
        engine.prepareCalledMove(action.pokemonId, action.moveId, copied);
        const { moveId } = action;
        const aims = engine
          .getLegalActions(activeOf(engine).playerId)
          .filter((legal) => legal.kind === ActionKind.UseMove && legal.moveId === moveId);
        const aim = aims[Math.floor(random() * aims.length)];
        if (aim === undefined || random() < 0.3) {
          continue;
        }
        action = engine.withCopiedMon(aim);
      }

      const context = `action ${played}: ${JSON.stringify(action)}`;
      const { playerId } = activeOf(engine);
      const result = engine.submitAction(playerId, action);
      if (!result.success) {
        continue;
      }
      remote.engine.prepareReceivedAction(action);
      expect(isLegal(remote.engine, action), context).toBe(true);
      expect(remote.engine.submitAction(playerId, action).error, context).toBeUndefined();
      expect(battleStateChecksum(remote.state), context).toBe(battleStateChecksum(state));
      if (result.events.some((event) => event.type === BattleEventType.BattleEnded)) {
        break;
      }
    }

    const replayed = runReplay(
      local.engine.exportReplay(),
      () => buildRandomBattle(seed, CALL_MOVES).engine,
    );
    // Not `local`: its player may have stopped on a called move they were only looking at.
    expect(battleStateChecksum(replayed.getGameState(""))).toBe(battleStateChecksum(remote.state));
  });
});
