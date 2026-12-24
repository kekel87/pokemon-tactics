import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Category } from "../enums/category";
import { EffectKind } from "../enums/effect-kind";
import { StatusType } from "../enums/status-type";
import { buildRandomBattle, FORM_MOVES, FORM_SPECIES, pickRandomPlay } from "../testing";
import type { DamageEstimate } from "../types/damage-estimate";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { createPrng } from "../utils/prng";
import { isOhkoMove } from "./ohko";

/** The forecast shown before a hit against what the hit then does, over whole random battles. */
const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);
/** Moves whose damage depends on the target's back or on where it hides, too rare in a random draw. */
const EXPOSING_MOVES = ["pursuit", "gust", "surf", "earthquake", "fly", "dig", "dive"];
const MAX_ACTIONS = 300;

interface Forecast {
  readonly estimate: DamageEstimate | null;
  readonly currentHp: number;
}

/** K.O. en un coup and Tout ou Rien don't go through the damage formula. */
function hasForecast(move: MoveDefinition): boolean {
  return (
    move.category !== Category.Status &&
    !isOhkoMove(move) &&
    !move.effects.some((effect) => effect.kind === EffectKind.FinalGambit)
  );
}

/** Clone, Abri and the like change a hit in ways the forecast leaves out. */
const isExposed = (pokemon: PokemonInstance): boolean =>
  pokemon.currentHp > 0 && pokemon.substituteHp === undefined && pokemon.activeDefense === null;

describe("damage forecast", () => {
  it.each([
    ...SEEDS.map((seed) => ({ seed, moves: [], species: undefined })),
    ...SEEDS.map((seed) => ({ seed, moves: EXPOSING_MOVES, species: undefined })),
    ...SEEDS.map((seed) => ({ seed, moves: FORM_MOVES, species: FORM_SPECIES })),
  ])(
    "holds for every hit of a random battle (seed $seed, $moves)",
    ({ seed, moves, species }) => {
      const { engine, state, moveRegistry } = buildRandomBattle(seed, moves, 2, species);
      const random = createPrng(seed);

      for (let played = 0; played < MAX_ACTIONS; played++) {
        const action = pickRandomPlay(engine, moveRegistry, random);
        const active = state.pokemon.get(state.activePokemonId);
        if (!active) {
          throw new Error("nobody's turn");
        }
        const move =
          action.kind === ActionKind.UseMove ? moveRegistry.get(action.moveId) : undefined;
        const forecasts = new Map<string, Forecast>();
        if (
          move !== undefined &&
          action.kind === ActionKind.UseMove &&
          hasForecast(move) &&
          move.callMove === undefined &&
          !active.volatileStatuses.some((status) => status.type === StatusType.Confused)
        ) {
          for (const target of state.pokemon.values()) {
            if (target.id !== active.id && isExposed(target)) {
              forecasts.set(target.id, {
                estimate: engine.estimateDamage(
                  active.id,
                  move.id,
                  target.id,
                  action.targetPosition,
                ),
                currentHp: target.currentHp,
              });
            }
          }
        }

        const { events } = engine.submitAction(active.playerId, action);
        const nextTurn = events.findIndex((event) => event.type === BattleEventType.TurnStarted);
        const ownEvents = nextTurn === -1 ? events : events.slice(0, nextTurn);
        for (const [id, { estimate, currentHp }] of forecasts) {
          const hits = ownEvents.flatMap((event) =>
            event.type === BattleEventType.DamageDealt && event.targetId === id && !event.recoil
              ? [event.amount]
              : [],
          );
          const total = hits.reduce((sum, amount) => sum + amount, 0);
          const hasChangedMidway = ownEvents.some(
            (event) =>
              (event.type === BattleEventType.CriticalHit && event.targetId === id) ||
              // Armurouillée and the like, between two hits of the same move.
              (hits.length > 1 &&
                event.type === BattleEventType.StatChanged &&
                event.targetId === id) ||
              // Momie takes the talent of the attacker after the first hit.
              (hits.length > 1 && event.type === BattleEventType.AbilityChanged),
          );
          if (total === 0 || hasChangedMidway) {
            continue;
          }
          const context = `action ${played}, ${move?.id} on ${id}: ${hits.join("+")}`;
          expect(total, context).toBeLessThanOrEqual(estimate?.max ?? 0);
          // Peau Dure and the like can fell the user before its last hits.
          const isCutShort = ownEvents.some(
            (event) => event.type === BattleEventType.PokemonKo && event.pokemonId === active.id,
          );
          if (isCutShort) {
            continue;
          }
          // Fermeté, Ceinture Force and Bandeau leave 1 HP.
          expect(total, context).toBeGreaterThanOrEqual(
            Math.min(estimate?.min ?? 0, currentHp - 1),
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
