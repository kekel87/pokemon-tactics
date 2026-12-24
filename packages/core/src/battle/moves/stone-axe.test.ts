import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EntryHazardKind } from "../../enums/entry-hazard-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { damageTo, FOE_TILE, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const trap = { kind: EntryHazardKind.StealthRock, tile: FOE_TILE, layers: 1 };

describe("Hache de Pierre (stone-axe)", () => {
  it("lays Piège de Roc under the foe it hits, without hurting it twice", () => {
    const { state, events, foe } = playMove("stone-axe");

    expect(state.entryHazards).toEqual([trap]);
    expect(damageTo(events, "foe")).toBe(400 - foe.currentHp);
  });

  it("lays it under a Clone too", () => {
    expect(playMove("stone-axe", { foe: { substituteHp: 100 } }).state.entryHazards).toEqual([
      trap,
    ]);
  });

  it("lays nothing on a miss, nor with Sans Limite, nor when its user falls", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.95);
    expect(playMove("stone-axe").state.entryHazards).toEqual([]);

    vi.spyOn(Math, "random").mockReturnValue(0.3);
    const cases: { caster: Partial<PokemonInstance>; foe?: Partial<PokemonInstance> }[] = [
      { caster: { abilityId: "sheer-force" } },
      { caster: { currentHp: 5 }, foe: { abilityId: "rough-skin" } },
    ];
    for (const { caster, foe } of cases) {
      const played = playMove("stone-axe", { caster, foe });
      expect(played.foe.currentHp).toBeLessThan(400);
      expect(played.state.entryHazards).toEqual([]);
    }
  });

  it("lays it where it struck a foe that Bouton Fuite sends home", () => {
    for (const moveId of ["stone-axe", "ceaseless-edge"]) {
      const { state, foe } = playMove(moveId, {
        foe: { heldItemId: HeldItemId.EjectButton, spawnPosition: { x: 5, y: 5 } },
      });
      expect(foe.position).toEqual({ x: 5, y: 5 });
      expect(state.entryHazards?.map(({ tile }) => tile)).toEqual([FOE_TILE]);
    }
  });

  it("lays it past Écran Poudre", () => {
    expect(playMove("stone-axe", { foe: { abilityId: "shield-dust" } }).state.entryHazards).toEqual(
      [trap],
    );
  });
});
