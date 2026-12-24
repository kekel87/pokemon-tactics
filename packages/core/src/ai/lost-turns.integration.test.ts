import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import { buildRandomBattle, FORM_MOVES, FORM_SPECIES } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import { createPrng } from "../utils/prng";
import { HARD_PROFILE } from "./ai-profiles";
import { pickScoredAction } from "./scored-ai";

/** Whole battles between two hard AIs: none of the moves they pick may be known to do nothing. */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
const MAX_ACTIONS = 300;

/** Only known once played: Cadeau draws its effect. */
const GAMBLES = new Set(["present"]);

/** What a move that does nothing leaves behind. */
const EMPTY_EVENTS: ReadonlySet<BattleEvent["type"]> = new Set([
  BattleEventType.MoveStarted,
  BattleEventType.PokemonMoved,
  BattleEventType.PokemonDashed,
  BattleEventType.RechargeStarted,
  BattleEventType.MoveFailed,
  BattleEventType.FutureSightFailed,
  BattleEventType.EndeavorFailed,
]);

const isEmpty = (event: BattleEvent): boolean =>
  EMPTY_EVENTS.has(event.type) ||
  (event.type === BattleEventType.DamageDealt && (event.amount === 0 || event.recoil === true));

describe("the hard AI", () => {
  it.each([
    ...SEEDS.map((seed) => [seed, "anybody"] as const),
    ...SEEDS.slice(0, 30).map((seed) => [seed, "forms"] as const),
  ])(
    "never plays a move for nothing (seed %i, %s)",
    (seed, cast) => {
      const { engine, state, moveRegistry } =
        cast === "forms"
          ? buildRandomBattle(seed, FORM_MOVES, 2, FORM_SPECIES)
          : buildRandomBattle(seed);
      const random = createPrng(seed);

      for (let played = 0; played < MAX_ACTIONS; played++) {
        const active = state.pokemon.get(state.activePokemonId);
        if (!active) {
          throw new Error("nobody's turn");
        }
        const legal = engine.getLegalActions(active.playerId);
        const action = pickScoredAction(legal, state, moveRegistry, engine, HARD_PROFILE, random);
        const isConfused = active.volatileStatuses.some(
          (status) => status.type === StatusType.Confused,
        );

        const { events } = engine.submitAction(active.playerId, action);

        if (
          action.kind === ActionKind.UseMove &&
          !isConfused &&
          !GAMBLES.has(action.moveId) &&
          moveRegistry.get(action.moveId)?.callMove === undefined &&
          events.length > 0
        ) {
          const nextTurn = events.findIndex((event) => event.type === BattleEventType.TurnStarted);
          const ownEvents = nextTurn === -1 ? events : events.slice(0, nextTurn);
          expect(ownEvents.every(isEmpty), `action ${played}: ${JSON.stringify(action)}`).toBe(
            false,
          );
        }
        if (events.some((event) => event.type === BattleEventType.BattleEnded)) {
          return;
        }
      }
    },
    30_000,
  );
});
