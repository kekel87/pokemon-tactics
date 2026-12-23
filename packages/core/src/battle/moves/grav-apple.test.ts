import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { FieldGlobalKind } from "../../enums/field-global-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { FOE_TILE, playMove, setupMove } from "../../testing";
import type { BattleState } from "../../types/battle-state";
import { postFieldGlobalZone } from "../field-global-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVE = "grav-apple";

function gravityAround(state: BattleState, id: string): void {
  const pokemon = state.pokemon.get(id);
  if (!pokemon) {
    throw new Error(`${id} is not on the board`);
  }
  postFieldGlobalZone(state, pokemon, FieldGlobalKind.Gravity);
}

describe("Force G (grav-apple)", () => {
  it("lowers the Defense of its target", () => {
    expect(playMove(MOVE).foe.statStages[StatName.Defense]).toBe(-1);
  });

  it("hits half as hard again under Gravité, as forecast", () => {
    const { engine, state } = setupMove(MOVE);
    const forecast = () => engine.previewMove("caster", MOVE, "foe")?.damage;
    expect(forecast()?.resolvedPower).toBe(90);
    gravityAround(state, "foe");
    expect(forecast()?.resolvedPower).toBe(135);

    const { min = Number.NaN, max = Number.NaN } = forecast() ?? {};
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: MOVE,
      targetPosition: FOE_TILE,
    });
    const lost = 400 - (state.pokemon.get("foe")?.currentHp ?? 0);
    expect(lost).toBeGreaterThanOrEqual(min);
    expect(lost).toBeLessThanOrEqual(max);
  });

  it("counts the zone of its target, not the one of its user", () => {
    const { engine, state } = setupMove(MOVE, {
      caster: { position: { x: 0, y: 0 } },
      foe: { position: { x: 5, y: 5 } },
    });
    gravityAround(state, "caster");
    expect(engine.estimateDamage("caster", MOVE, "foe")?.resolvedPower).toBe(90);
  });
});
