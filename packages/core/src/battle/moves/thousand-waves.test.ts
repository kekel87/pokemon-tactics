import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, damageTo, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";
import type { Position } from "../../types/position";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const at = CASTER_TILE;
const isHeld = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Trapped);

describe("Myria-Vagues (thousand-waves)", () => {
  it("wounds everyone within two tiles and holds them there", () => {
    const { events, foe, ally } = playMove("thousand-waves", {
      at,
      ally: { playerId: PlayerId.Player2, position: { x: 4, y: 2 } },
    });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(isHeld(foe)).toBe(true);
    expect(isHeld(ally())).toBe(true);
  });

  it("lets go once its user is three tiles away, and holds again if the step is undone", () => {
    const { engine, caster, foe } = playMove("thousand-waves", {
      at,
      foe: { position: { x: 4, y: 2 } },
      ally: { position: { x: 0, y: 0 } },
    });
    const walk = (path: Position[]) =>
      engine.submitAction(PlayerId.Player1, { kind: ActionKind.Move, pokemonId: "caster", path });
    expect(isHeld(foe)).toBe(true);

    expect(walk([{ x: 1, y: 2 }]).success).toBe(true);
    expect(isHeld(foe)).toBe(false);

    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(caster.position).toEqual(CASTER_TILE);
    expect(isHeld(foe)).toBe(true);
  });

  it("holds neither a Ghost nor the bearer of a Clone nor Carapace Mue", () => {
    const foes: Partial<PokemonInstance>[] = [
      { typeOverride: [PokemonType.Ghost] },
      { substituteHp: 400 },
      { heldItemId: "shed-shell" },
    ];
    for (const foe of foes) {
      expect(isHeld(playMove("thousand-waves", { at, foe }).foe)).toBe(false);
    }
  });
});
