import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import {
  buildRandomBattle,
  endTurnUntilActor,
  isCallMove,
  pickRandomPlay,
  setupMove,
} from "../testing";
import type { Action } from "../types/action";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { createPrng } from "../utils/prng";
import type { BattleEngine } from "./BattleEngine";
import { runReplay } from "./replay-runner";
import { battleStateChecksum } from "./state-checksum";

/**
 * Two engines on the same battle, as online: one plays, the other only gets the accepted actions.
 * Every mon knows a move that plays another one, the hardest case: its player sees the called move
 * before aiming it, and may then change their mind.
 */
/** Seed 295: a confused Mimique redirected to an ally the copied move can't aim at. */
const SEEDS = [...Array.from({ length: 40 }, (_, index) => index + 1), 295];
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe("synced battles", () => {
  it.each(SEEDS)(
    "two peers and a replay agree to the end (seed %i)",
    (seed) => {
      const local = buildRandomBattle(seed, CALL_MOVES);
      const remote = buildRandomBattle(seed, CALL_MOVES);
      const random = createPrng(seed);

      for (let played = 0; played < MAX_ACTIONS; played++) {
        const { engine, state, moveRegistry } = local;
        let action = pickRandomPlay(engine, moveRegistry, random);
        const active = activeOf(engine);
        // The AI prepares its called move itself; a player looks at it, then aims or gives up.
        if (isCallMove(action, moveRegistry) && active.pendingCalledMove === undefined) {
          const { moveId } = action;
          const aimed = engine.getGrid().getOccupant(action.targetPosition) ?? undefined;
          const prepared = engine.prepareCalledMove(active.id, moveId, aimed);
          // Nothing to call: the move is played as aimed, and fails.
          if (!("failed" in prepared)) {
            const aims = engine.legalAimsOf(moveId);
            const targetPosition = aims[Math.floor(random() * aims.length)];
            if (targetPosition === undefined || random() < 0.3) {
              continue;
            }
            action = { ...action, targetPosition };
          }
        }

        action = engine.withCopiedMon(action);

        const context = `action ${played}: ${JSON.stringify(action)}`;
        const { playerId } = active;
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
      expect(battleStateChecksum(replayed.getGameState(""))).toBe(
        battleStateChecksum(remote.state),
      );
    },
    30_000,
  );

  it("draws nothing when Imposteur has just copied Métronome", () => {
    const build = () => {
      const caster = { definitionId: "ditto", abilityId: "imposter", moveIds: ["tackle"] };
      return setupMove("tackle", { caster, foe: { moveIds: ["metronome", "tackle"] } });
    };
    const [local, remote] = [build(), build()];
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const rolls = vi.mocked(Math.random).mock.calls;

    local.engine.prepareCalledMove("caster", "metronome");

    expect(rolls).toHaveLength(0);
    expect(activeOf(remote.engine).id).toBe("caster");
  });

  it("keeps a held mon from dashing with a copied move", () => {
    const { engine, state } = setupMove("mirror-move", {
      caster: { statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] },
      foe: { lastUsedMoveId: "volt-tackle" },
    });
    vi.spyOn(Math, "random").mockReturnValue(0);
    endTurnUntilActor(engine, state, "foe");
    endTurnUntilActor(engine, state, "caster");
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "mirror-move",
      targetPosition: { x: 3, y: 2 },
      copiedMonId: "foe",
    });

    // Copied for nothing: the turn is spent on the spot.
    expect(result.events.map(({ type }) => type)).toContain(BattleEventType.MoveCopyFailed);
    expect(state.pokemon.get("caster")?.position).toEqual({ x: 2, y: 2 });
  });

  describe("an action that will be refused", () => {
    const forge = (moveId: string, extra: Partial<Extract<Action, { targetPosition: Position }>>) =>
      ({
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId,
        targetPosition: { x: 3, y: 2 },
        ...extra,
      }) as const;

    it("prepares nothing for a move the mon doesn't know, nor for another mon", () => {
      const { engine, state } = setupMove("tackle", { foe: { moveIds: ["metronome"] } });
      const roll = vi.spyOn(Math, "random");

      engine.prepareReceivedAction(forge("metronome", {}));
      engine.prepareReceivedAction(forge("metronome", { pokemonId: "foe" }));

      expect(roll).not.toHaveBeenCalled();
      expect([...state.pokemon.values()].some((mon) => mon.pendingCalledMove)).toBe(false);
    });

    it("copies only a mon in reach, and never sticks to the first one named", () => {
      const { engine, state } = setupMove("mirror-move", {
        foe: { lastUsedMoveId: "tackle" },
        ally: { playerId: PlayerId.Player2, lastUsedMoveId: "ember" },
      });
      const copied = () => state.pokemon.get("caster")?.pendingCalledMove?.calledMoveId;

      engine.prepareReceivedAction(forge("mirror-move", { copiedMonId: "ally" }));
      expect(copied()).toBe("ember");
      engine.prepareReceivedAction(forge("mirror-move", { copiedMonId: "foe" }));
      expect(copied()).toBe("tackle");
      engine.prepareReceivedAction(forge("mirror-move", { copiedMonId: "caster" }));
      expect(copied()).toBeUndefined();
    });
  });
});
