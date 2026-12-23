import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { PokemonType } from "../../enums/pokemon-type";
import { CASTER_TILE, damageTo, MockPokemon, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const UNTOUCHED: [string, string, Partial<PokemonInstance>, number][] = [
  ["v-create", "misses", { statStages: { ...MockPokemon.base.statStages, evasion: 6 } }, 0.99],
  ["diamond-storm", "misses", { statStages: { ...MockPokemon.base.statStages, evasion: 6 } }, 0.49],
  ["overheat", "misses", { statStages: { ...MockPokemon.base.statStages, evasion: 6 } }, 0.99],
  ["superpower", "misses", { statStages: { ...MockPokemon.base.statStages, evasion: 6 } }, 0.99],
  ["overheat", "meets Torche", { abilityId: "flash-fire" }, 0.3],
  ["close-combat", "meets a Ghost", { typeOverride: [PokemonType.Ghost] }, 0.3],
];

describe("what an attack does to its own user", () => {
  it.each(UNTOUCHED)("%s: nothing when it %s", (moveId, _case, foe, roll) => {
    vi.spyOn(Math, "random").mockReturnValue(roll);
    const { caster, events } = playMove(moveId, { foe });

    expect(damageTo(events, "foe")).toBe(0);
    expect(caster.statStages).toEqual(MockPokemon.base.statStages);
  });

  it("nothing when the zone catches nobody", () => {
    const { caster } = playMove("overheat", { at: CASTER_TILE, foe: { position: { x: 5, y: 5 } } });
    expect(caster.statStages).toEqual(MockPokemon.base.statStages);
  });

  it("still happens on a Clone", () => {
    const { caster } = playMove("superpower", { foe: { substituteHp: 300 } });
    expect(caster.statStages.attack).toBe(-1);
  });

  it("is paid whatever comes of it: Métalaser, Relâche, Dégommage", () => {
    const evasive = { statStages: { ...MockPokemon.base.statStages, evasion: 6 } };
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    expect(playMove("steel-beam", { foe: evasive }).caster.currentHp).toBe(200);
    expect(
      playMove("fling", { foe: evasive, caster: { heldItemId: "iron-ball" } }).caster.heldItemId,
    ).toBeUndefined();
    expect(
      playMove("spit-up", { foe: evasive, caster: { stockpileCount: 2 } }).caster.stockpileCount,
    ).toBe(0);
    const { caster } = playMove("fling", {
      caster: { heldItemId: "iron-ball" },
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    });
    expect(caster.heldItemId).toBeUndefined();
  });
});
