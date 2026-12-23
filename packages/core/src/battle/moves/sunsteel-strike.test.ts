import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FieldTerrain } from "../../enums/field-terrain";
import { HeldItemId } from "../../enums/held-item-id";
import { damageTo, FOE_TILE, playMove, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

type Mon = Partial<PokemonInstance>;

/** What the forecast promises and what the blow does. */
function strike(foe: Mon, ally?: Mon) {
  const options = { foe, ally };
  const { engine } = setupMove("sunsteel-strike", options);
  const { events, foe: struck } = playMove("sunsteel-strike", options);
  return {
    forecast: engine.estimateDamage("caster", "sunsteel-strike", "foe"),
    dealt: damageTo(events, "foe"),
    struck,
  };
}

describe("Choc Météore (sunsteel-strike)", () => {
  it("dashes to a foe three tiles away", () => {
    const at = { x: 5, y: 2 };
    const { caster, events } = playMove("sunsteel-strike", { at, foe: { position: at } });
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(caster.position).toEqual({ x: 4, y: 2 });
  });

  it.each(["multiscale", "filter", "fur-coat", "marvel-scale", "wonder-guard", "disguise"])(
    "strikes %s as if it had no talent, as forecast",
    (abilityId) => {
      const statusEffects = [{ type: "paralyzed" as const, remainingTurns: null }];
      const plain = strike({ statusEffects });
      const shielded = strike({ abilityId, statusEffects });

      expect(shielded.dealt).toBe(plain.dealt);
      expect(shielded.forecast).toEqual(plain.forecast);
    },
  );

  it("knocks out through Fermeté, not through Ceinture Force", () => {
    const frail = { currentHp: 5, maxHp: 5 };
    expect(strike({ ...frail, abilityId: "sturdy" }).struck.currentHp).toBe(0);
    expect(strike({ ...frail, heldItemId: HeldItemId.FocusSash }).struck.currentHp).toBe(1);
  });

  it("is stopped by a Garde-Talent, which keeps the talent of its holder", () => {
    const heldItemId = HeldItemId.AbilityShield;
    const plain = strike({});
    const shielded = strike({ abilityId: "multiscale", heldItemId });
    expect(shielded.dealt).toBeLessThan(plain.dealt);
    expect(shielded.forecast?.max).toBeLessThan(plain.forecast?.max ?? 0);
  });

  it("ignores Garde Amie beside its target", () => {
    const friend = (abilityId?: string) =>
      strike({}, { playerId: "player-2", position: { x: 3, y: 3 }, abilityId });
    expect(friend("friend-guard").dealt).toBe(friend().dealt);
    expect(friend("friend-guard").forecast).toEqual(friend().forecast);
  });

  it("ignores Toison Herbue on its grass", () => {
    const onGrass = (abilityId?: string) => {
      const { engine, state } = setupMove("sunsteel-strike", { foe: { abilityId } });
      state.fieldTerrains.push({
        casterId: "foe",
        kind: FieldTerrain.Grassy,
        anchor: FOE_TILE,
        tiles: [FOE_TILE],
        remainingTurns: 5,
      });
      return engine.estimateDamage("caster", "sunsteel-strike", "foe");
    };
    expect(onGrass("grass-pelt")).toEqual(onGrass());
  });

  it("still answers to a talent that no breaker silences: Peau Dure", () => {
    const { caster } = playMove("sunsteel-strike", { foe: { abilityId: "rough-skin" } });
    expect(caster.currentHp).toBeLessThan(400);
  });
});
