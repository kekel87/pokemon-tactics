import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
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

describe("Ancrage (anchor-shot)", () => {
  it("wounds the foe and holds it while its user stays beside it, even through an undone step", () => {
    const { engine, caster, foe, events } = playMove("anchor-shot");
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(isHeld(foe)).toBe(true);

    const step = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    expect(step.success).toBe(true);
    expect(isHeld(foe)).toBe(false);

    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(caster.position).toEqual(CASTER_TILE);
    expect(isHeld(foe)).toBe(true);
  });

  it("wounds a Ghost and the bearer of Carapace Mue without holding them", () => {
    const foes: Partial<PokemonInstance>[] = [
      { typeOverride: [PokemonType.Ghost] },
      { heldItemId: HeldItemId.ShedShell },
    ];
    for (const foe of foes) {
      const played = playMove("anchor-shot", { foe });
      expect(played.foe.currentHp).toBeLessThan(400);
      expect(isHeld(played.foe)).toBe(false);
    }
  });
});
