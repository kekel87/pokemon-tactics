import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import {
  CASTER_TILE,
  damageTo,
  endTurnsUntil,
  MockPokemon,
  playMove,
  setupMove,
  volatile,
} from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { isExposed } from "../exposed";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const open = volatile(StatusType.Exposed);
const evasive = { statStages: { ...MockPokemon.base.statStages, [StatName.Evasion]: 6 } };

/** Damage of a blow on a foe, exposed or not, checked against its forecast. */
function blow(moveId: string, foe: Partial<PokemonInstance>): number {
  const { engine } = setupMove(moveId, { foe });
  const estimate = engine.estimateDamage("caster", moveId, "foe");
  const dealt = damageTo(playMove(moveId, { foe }).events, "foe");
  expect(dealt).toBeGreaterThanOrEqual(estimate?.min ?? Number.NaN);
  expect(dealt).toBeLessThanOrEqual(estimate?.max ?? Number.NaN);
  return dealt;
}

describe("Charge Glaive (glaive-rush)", () => {
  it("leaves its user exposed until its next turn", () => {
    const battle = playMove("glaive-rush");
    expect(isExposed(battle.caster)).toBe(true);
    endTurnsUntil(battle, "foe");
    expect(isExposed(battle.caster)).toBe(true);
    endTurnsUntil(battle, "caster");
    expect(isExposed(battle.caster)).toBe(false);
  });

  it("does so on a Clone, not on Abri, a Fairy or a miss", () => {
    expect(isExposed(playMove("glaive-rush", { foe: { substituteHp: 300 } }).caster)).toBe(true);
    for (const foe of [
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      { typeOverride: [PokemonType.Fairy] },
    ]) {
      expect(isExposed(playMove("glaive-rush", { foe }).caster), JSON.stringify(foe)).toBe(false);
    }
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    expect(isExposed(playMove("glaive-rush", { foe: evasive }).caster)).toBe(false);
  });

  it("doubles every blow taken, as forecast, on the Clone too", () => {
    const usual = blow("tackle", {});
    expect(blow("tackle", open)).toBe(usual * 2);
    const { foe } = playMove("tackle", { foe: { ...open, substituteHp: 300 } });
    expect(300 - (foe.substituteHp ?? 0)).toBe(usual * 2);
  });

  it("leaves damage set in advance alone", () => {
    expect(blow("super-fang", open)).toBe(blow("super-fang", {}));
  });

  it("makes every move land, one-hit K.O. included, as forecast", () => {
    for (const moveId of ["tackle", "fissure"]) {
      const foe = { ...open, ...evasive };
      const { engine } = setupMove(moveId, { foe });
      expect(engine.previewMove("caster", moveId, "foe")?.accuracy).toBeNull();
      expect(damageTo(playMove(moveId, { foe }).events, "foe"), moveId).toBeGreaterThan(0);
    }
  });

  it("does not open Abri", () => {
    const foe = { ...open, activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } };
    expect(damageTo(playMove("tackle", { foe }).events, "foe")).toBe(0);
  });

  it("stays when a move made after the attack is taken back", () => {
    const battle = playMove("glaive-rush", { foe: { position: { x: 3, y: 2 } } });
    const from = { ...battle.caster.position };
    const moved = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: from.x, y: from.y + 1 }],
    });
    expect(moved.success).toBe(true);
    const undone = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: "caster",
    });
    expect(undone.success).toBe(true);
    expect(battle.state.pokemon.get("caster")?.position).toEqual(CASTER_TILE);
    expect(battle.state.pokemon.get("caster")?.volatileStatuses).toHaveLength(1);
  });
});
