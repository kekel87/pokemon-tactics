import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { foreseenDamage, playMove } from "../../testing";
import { SPITE_CT_PENALTY } from "../handlers/handle-spite-ct-tax";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Sort Sinistre (eerie-spell)", () => {
  it("strikes and delays the next turn of its target like Dépit", () => {
    const battle = playMove("eerie-spell");
    expect(foreseenDamage(battle)).toBeGreaterThan(0);
    expect(battle.foe.pendingCtPenalty).toBe(SPITE_CT_PENALTY);
  });

  it("is a sound: it goes past a Clone, and stops at Anti-Bruit", () => {
    const behindClone = playMove("eerie-spell", { foe: { substituteHp: 100 } }).foe;
    expect(behindClone.substituteHp).toBe(100);
    expect(behindClone.pendingCtPenalty).toBe(SPITE_CT_PENALTY);
    expect(
      playMove("eerie-spell", { foe: { abilityId: "soundproof" } }).foe.pendingCtPenalty,
    ).toBeUndefined();
  });

  it("does nothing to a Dark type, nor to a target it knocks out", () => {
    for (const foe of [{ typeOverride: [PokemonType.Dark] }, { currentHp: 1 }]) {
      expect(playMove("eerie-spell", { foe }).foe.pendingCtPenalty).toBeUndefined();
    }
  });
});
