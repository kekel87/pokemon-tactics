import { loadData } from "@pokemon-tactic/data";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scoreAction } from "../../ai/action-scorer";
import { HARD_PROFILE } from "../../ai/ai-profiles";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { FOE_TILE, MockPokemon, playMove, setupMove, volatile } from "../../testing";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { SemiInvulnerableState } from "../../types/semi-invulnerable-state";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "dragon-darts";
const SECOND_TILE = { x: 4, y: 2 };
const PROTECTED: Partial<PokemonInstance> = {
  activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 },
};

const action = {
  kind: ActionKind.UseMove,
  pokemonId: "caster",
  moveId: MOVE,
  targetPosition: FOE_TILE,
};

function board(foe: Partial<PokemonInstance> = {}, second: Partial<PokemonInstance> = {}) {
  return { foe, ally: { playerId: PlayerId.Player2, position: SECOND_TILE, ...second } };
}

function hitsOn(events: readonly BattleEvent[], targetId: string): number {
  return events.filter(
    (event) =>
      event.type === BattleEventType.DamageDealt && event.targetId === targetId && event.amount > 0,
  ).length;
}

/** Hits taken by the foe aimed at, then by its neighbour. */
function shares(options: ReturnType<typeof board>): [number, number] {
  const { events } = playMove(MOVE, options);
  return [hitsOn(events, "foe"), hitsOn(events, "ally")];
}

describe("Draco-Flèches (dragon-darts)", () => {
  it("hits a lone foe twice", () => {
    const { events } = playMove(MOVE);
    expect(hitsOn(events, "foe")).toBe(2);
    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.MultiHitComplete, totalHits: 2 }),
    );
  });

  it("gives one dart to each of two foes side by side", () => {
    expect(shares(board())).toEqual([1, 1]);
  });

  it.each([
    ["too far from the target", { position: { x: 5, y: 2 } }],
    ["fainted", { currentHp: 0 }],
    ["on the user's side", { playerId: PlayerId.Player1 }],
  ])("ignores a neighbour %s", (_case, second) => {
    expect(shares(board({}, second))).toEqual([2, 0]);
  });

  it("takes the neighbour closest to its user", () => {
    const { engine } = setupMove(MOVE, board());
    const tiles = engine.tilesHitBy("caster", MOVE, FOE_TILE);
    expect(tiles).toEqual([FOE_TILE, SECOND_TILE]);
  });

  it.each([
    ["of the Fée type", { typeOverride: [PokemonType.Fairy] }],
    ["under the ground", { semiInvulnerableState: SemiInvulnerableState.Burrowing }],
  ])("sends both darts at the other when one foe is %s", (_case, sheltered) => {
    expect(shares(board({}, sheltered))).toEqual([2, 0]);
    expect(shares(board(sheltered, {}))).toEqual([0, 2]);
  });

  it("sends both darts at the other when one foe is behind Abri, wherever it aims", () => {
    for (const [sheltered, struck] of [
      ["foe", "ally"],
      ["ally", "foe"],
    ] as const) {
      const { engine, state } = setupMove(MOVE, board());
      Object.assign(state.pokemon.get(sheltered) ?? {}, PROTECTED);
      const { events } = engine.submitAction(PlayerId.Player1, action);
      expect(hitsOn(events, struck)).toBe(2);
      expect(hitsOn(events, sheltered)).toBe(0);
    }
  });

  it("goes round Abri without a word, and breaks on it with nobody else to hit", () => {
    const blocks = (options: Parameters<typeof playMove>[1]) =>
      playMove(MOVE, options).events.filter(({ type }) => type === BattleEventType.DefenseTriggered)
        .length;
    expect(blocks(board(PROTECTED))).toBe(0);
    expect(blocks({ foe: PROTECTED })).toBe(1);
  });

  it("sends both darts at the other when one foe dodges", () => {
    const elusive = { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 6 } };
    vi.mocked(Math.random).mockReturnValue(0.9);
    expect(shares(board(elusive))).toEqual([0, 2]);
  });

  it("lets a dart through once the first has broken a Clone", () => {
    const { foe } = playMove(MOVE, { foe: { substituteHp: 1, ...volatile(StatusType.Raging) } });
    expect(foe.substituteHp ?? 0).toBe(0);
    expect(foe.currentHp).toBeLessThan(400);
  });

  it.each([
    ["alone", { foe: {} }],
    ["side by side", board()],
    ["next to a Fée", board({}, { typeOverride: [PokemonType.Fairy] })],
  ])("forecasts what lands on a foe %s", (_case, options) => {
    const { engine } = setupMove(MOVE, options);
    const damage = engine.previewMove("caster", MOVE, "foe", FOE_TILE)?.damage;
    const { foe } = playMove(MOVE, options);
    const lost = 400 - foe.currentHp;
    expect(lost).toBeGreaterThanOrEqual(damage?.min ?? Number.NaN);
    expect(lost).toBeLessThanOrEqual(damage?.max ?? Number.NaN);
  });

  it("forecasts both darts at most when the neighbour may dodge", () => {
    const forecast = (options: Parameters<typeof setupMove>[1]) =>
      setupMove(MOVE, options).engine.previewMove("caster", MOVE, "foe", FOE_TILE)?.damage;
    const elusive = { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 1 } };
    const uncertain = forecast(board({}, elusive));
    expect(uncertain?.min).toBe(forecast(board())?.min);
    expect(uncertain?.max).toBe(forecast({})?.max);
  });

  it("forecasts the dart of the foe it doesn't aim at", () => {
    const { engine } = setupMove(MOVE, board());
    const single = engine.previewMove("caster", MOVE, "foe", FOE_TILE)?.damage;
    expect(engine.previewMove("caster", MOVE, "ally", FOE_TILE)?.damage?.max).toBe(single?.max);
  });

  it("knows it can reach a foe out of range through its neighbour", () => {
    const far = { x: 5, y: 2 };
    const { engine, state } = setupMove(MOVE, {
      caster: { position: { x: 0, y: 2 } },
      foe: { position: { x: 4, y: 2 } },
      ally: { playerId: PlayerId.Player2, position: far },
    });
    const caster = state.pokemon.get("caster") ?? MockPokemon.base;
    const second = state.pokemon.get("ally") ?? MockPokemon.base;
    expect(engine.canHitFrom(caster, MOVE, second)).toBe(true);
    // Once it has stepped away from its neighbour, no longer.
    expect(engine.canHitFrom(caster, MOVE, { ...second, position: { x: 5, y: 3 } })).toBe(false);
  });

  it("is worth playing on Abri for the AI only with somebody else next to it", () => {
    const moves = new Map(loadData().moves.map((move) => [move.id, move]));
    const score = (options: Parameters<typeof setupMove>[1]) => {
      const { engine, state } = setupMove(MOVE, options);
      return scoreAction(action, state, moves, engine, HARD_PROFILE);
    };
    expect(score(board(PROTECTED))).toBeGreaterThan(0);
    expect(score({ foe: PROTECTED })).toBeLessThan(0);
  });
});
