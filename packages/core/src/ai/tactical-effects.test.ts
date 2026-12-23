import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { StatusType } from "../enums/status-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, MockPokemon, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE } from "./ai-profiles";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

type Board = Partial<Record<"caster" | "foe" | "ally", Partial<PokemonInstance>>>;

function score(moveId: string, targetPosition: Position, board: Board = {}): number {
  const { engine, state } = setupMove(moveId, board);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition },
    state,
    MOVES,
    engine,
    HARD_PROFILE,
  );
}

const stages = (changes: Partial<PokemonInstance["statStages"]>) => ({
  statStages: { ...MockPokemon.base.statStages, ...changes },
});
const withStatus = (type: StatusType) => ({ statusEffects: [{ type, remainingTurns: null }] });

describe("the AI and Stockage", () => {
  it("stores up to three charges", () => {
    expect(score("stockpile", CASTER_TILE)).toBeGreaterThan(0);
    expect(score("stockpile", CASTER_TILE, { caster: { stockpileCount: 3 } })).toBe(-1);
  });

  it("swallows them once hurt, all the better with more charges", () => {
    const swallow = (stockpileCount: number, currentHp: number) =>
      score("swallow", CASTER_TILE, { caster: { stockpileCount, currentHp, maxHp: 100 } });

    expect(swallow(0, 20)).toBe(-1);
    expect(swallow(2, 100)).toBe(-1);
    expect(swallow(1, 20)).toBeGreaterThan(0);
    expect(swallow(3, 20)).toBeGreaterThan(swallow(1, 20));
  });
});

it("plays Extravaillance, above all with a status to cure", () => {
  const healthy = score("take-heart", CASTER_TILE);
  const burned = score("take-heart", CASTER_TILE, { caster: withStatus(StatusType.Burned) });

  expect(healthy).toBeGreaterThan(0);
  expect(burned).toBeGreaterThan(healthy);
});

it.each(["coaching", "aromatic-mist"])("boosts an ally that can use it: %s", (moveId) => {
  const maxed = stages({ attack: 6, defense: 6, spDefense: 6 });

  expect(score(moveId, ALLY_TILE, { ally: {} })).toBeGreaterThan(0);
  expect(score(moveId, ALLY_TILE, { ally: maxed })).toBe(-1);
  expect(score(moveId, ALLY_TILE, { ally: { abilityId: "contrary" } })).toBe(-1);
});

it("keeps Piège de Venin for poisoned foes", () => {
  const poisoned = withStatus(StatusType.Poisoned);
  const drained = { ...poisoned, ...stages({ attack: -6, spAttack: -6, speed: -6 }) };
  const play = (foe: Partial<PokemonInstance>) => score("venom-drench", FOE_TILE, { foe });

  expect(play(poisoned)).toBeGreaterThan(0);
  expect(play({})).toBe(-1);
  expect(play(drained)).toBe(-1);
  expect(play({ ...poisoned, substituteHp: 50 })).toBe(-1);
});

it("throws an item with Dégommage only when it pays", () => {
  const play = (heldItemId: HeldItemId, foe: Partial<PokemonInstance> = {}) =>
    score("fling", FOE_TILE, { caster: { heldItemId }, foe });

  expect(play(HeldItemId.IronBall)).toBeGreaterThan(0);
  expect(play(HeldItemId.Leftovers)).toBeLessThan(0);
  expect(play(HeldItemId.Leftovers, { currentHp: 1 })).toBeGreaterThan(0);
});
