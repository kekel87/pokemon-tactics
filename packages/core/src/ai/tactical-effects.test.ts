import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, MockPokemon, setupMove, volatile } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

type Board = Partial<Record<"caster" | "foe" | "ally", Partial<PokemonInstance>>>;

function score(
  moveId: string,
  targetPosition: Position,
  board: Board = {},
  profile: AiProfile = HARD_PROFILE,
): number {
  const { engine, state } = setupMove(moveId, board);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition },
    state,
    MOVES,
    engine,
    profile,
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

  it("strikes rather than stores when a foe is within reach", () => {
    expect(score("stockpile", CASTER_TILE, { caster: { moveIds: ["stockpile", "tackle"] } })).toBe(
      -1,
    );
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

it("lets go of a boost or a heal that would do nothing", () => {
  const contrary = { abilityId: "contrary" };
  const blocked = {
    ...volatile(StatusType.HealBlocked),
    currentHp: 20,
    maxHp: 100,
    stockpileCount: 3,
  };

  expect(score("swallow", CASTER_TILE, { caster: blocked })).toBe(-1);
  expect(score("stockpile", CASTER_TILE, { caster: contrary })).toBe(-1);
  expect(score("swords-dance", CASTER_TILE, { caster: contrary })).toBe(-1);
  expect(score("stockpile", CASTER_TILE, { caster: stages({ defense: 6, spDefense: 6 }) })).toBe(
    -1,
  );
  expect(
    score("venom-drench", FOE_TILE, { foe: { ...withStatus(StatusType.Poisoned), ...contrary } }),
  ).toBe(-1);
});

it("still cures itself with Extravaillance once its stages are maxed", () => {
  const maxed = stages({ spAttack: 6, spDefense: 6 });
  const burned = { ...maxed, ...withStatus(StatusType.Burned) };

  expect(score("take-heart", CASTER_TILE, { caster: burned })).toBeGreaterThan(0);
  expect(score("take-heart", CASTER_TILE, { caster: maxed })).toBe(-1);
});

it.each([
  ["no attack", []],
  ["an attack within reach", ["tackle"]],
])("would rather boost an ally than end its turn: %s", (_label, attacks) => {
  const board = { caster: { moveIds: ["coaching", ...attacks] }, ally: {} };
  const { engine, state } = setupMove("coaching", board);
  const endTurn = Math.max(
    ...Object.values(Direction).map((direction) =>
      scoreAction(
        { kind: ActionKind.EndTurn, pokemonId: "caster", direction },
        state,
        MOVES,
        engine,
        HARD_PROFILE,
      ),
    ),
  );

  expect(score("coaching", ALLY_TILE, board)).toBeGreaterThan(endTurn);
});

it("only howls for allies whose Attack can rise", () => {
  expect(score("howl", CASTER_TILE)).toBeGreaterThan(0);
  expect(score("howl", CASTER_TILE, { caster: stages({ attack: 6 }) })).toBe(-1);
  expect(score("howl", CASTER_TILE, { caster: { abilityId: "contrary" } })).toBe(-1);
});

it("doesn't heal an ally under Anti-Soin", () => {
  const hurt = { currentHp: 20, maxHp: 100 };

  expect(score("heal-pulse", ALLY_TILE, { ally: hurt })).toBeGreaterThan(0);
  expect(
    score("heal-pulse", ALLY_TILE, { ally: { ...hurt, ...volatile(StatusType.HealBlocked) } }),
  ).toBe(0);
});

it("reads the zone a dash strikes from, however short its aim", () => {
  const far = { x: CASTER_TILE.x + 3, y: CASTER_TILE.y };
  const zone = { x: far.x - 1, y: far.y };
  const { engine, state } = setupMove("volt-tackle", { foe: { position: far } });
  const aimAt = (targetPosition: Position) =>
    scoreAction(
      { kind: ActionKind.UseMove, pokemonId: "caster", moveId: "volt-tackle", targetPosition },
      state,
      MOVES,
      engine,
      HARD_PROFILE,
    );

  const near = { x: CASTER_TILE.x + 1, y: CASTER_TILE.y };
  const withoutZone = aimAt(far);
  state.fieldTerrains = [
    {
      kind: FieldTerrain.Electric,
      casterId: "caster",
      tiles: [zone],
      anchor: zone,
      remainingTurns: 5,
    },
  ];

  expect(aimAt(far)).toBeGreaterThan(withoutZone);
  expect(aimAt(near)).toBe(aimAt(far));
});

it.each([
  ["howl", CASTER_TILE],
  ["acupressure", ALLY_TILE],
  ["helping-hand", ALLY_TILE],
])("strikes rather than boosts on Facile: %s", (moveId, tile) => {
  const board = {
    caster: { moveIds: [moveId, "thunderbolt"] },
    foe: { typeOverride: [PokemonType.Water], currentHp: 200, maxHp: 200 },
    ally: {},
  };

  const strike = score("thunderbolt", FOE_TILE, board, EASY_PROFILE);

  expect(strike).toBeGreaterThan(score(moveId, tile, board, EASY_PROFILE));
});

it.each(["acupressure", "helping-hand"])("settles for a small boost near a foe: %s", (moveId) => {
  const near = { caster: { moveIds: [moveId, "tackle"] }, ally: {} };
  const unarmed = { caster: { moveIds: [moveId] }, ally: {} };

  expect(score(moveId, ALLY_TILE, near, MEDIUM_PROFILE)).toBeLessThan(
    score(moveId, ALLY_TILE, unarmed, MEDIUM_PROFILE),
  );
});

it("spares an ally with Contraire from Acupression", () => {
  expect(score("acupressure", ALLY_TILE, { ally: {} })).toBeGreaterThan(0);
  expect(score("acupressure", ALLY_TILE, { ally: { abilityId: "contrary" } })).toBe(-1);
});
