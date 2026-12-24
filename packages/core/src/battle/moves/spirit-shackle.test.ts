import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, damageTo, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isHeld = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Trapped);

describe("Tisse Ombre (spirit-shackle)", () => {
  it("holds a foe three tiles away, lets go at four, and holds again if the step is undone", () => {
    const at = { x: 5, y: 2 };
    const { engine, caster, foe, events } = playMove("spirit-shackle", {
      at,
      foe: { position: at },
    });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(isHeld(foe)).toBe(true);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    expect(caster.position).toEqual({ x: 1, y: 2 });
    expect(isHeld(foe)).toBe(false);

    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(caster.position).toEqual(CASTER_TILE);
    expect(isHeld(foe)).toBe(true);
  });

  it("does not hold a foe behind its Clone", () => {
    expect(isHeld(playMove("spirit-shackle", { foe: { substituteHp: 400 } }).foe)).toBe(false);
  });
});
