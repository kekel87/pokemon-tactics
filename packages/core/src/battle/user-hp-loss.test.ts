import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../enums/defensive-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import {
  ALLY_TILE,
  CASTER_TILE,
  FOE_TILE,
  playMove,
  setupMove,
  volatile,
  ZERO_STAT_STAGES,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

interface Case {
  readonly caster?: Partial<PokemonInstance>;
  readonly foe?: Partial<PokemonInstance>;
  readonly ally?: Partial<PokemonInstance>;
  readonly at?: Position;
}

function forecastOf(moveId: string, options: Case = {}) {
  return setupMove(moveId, options).engine.previewUserHpLoss(
    "caster",
    moveId,
    options.at ?? FOE_TILE,
  );
}

function lossOf(moveId: string, options: Case = {}): number {
  return (options.caster?.currentHp ?? 400) - playMove(moveId, options).caster.currentHp;
}

const GHOST = { typeOverride: [PokemonType.Ghost] };
const PROTECTED = { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } };
const IN_FLIGHT = { semiInvulnerableState: SemiInvulnerableState.Flying };
const DAMP = { abilityId: "damp" };
const LIFE_ORB = { heldItemId: HeldItemId.LifeOrb };
const EMPTY_TILE = { x: 1, y: 2 };
const MAXED = { statStages: { ...ZERO_STAT_STAGES, attack: 6, spAttack: 6, speed: 6 } };

describe("BattleEngine.previewUserHpLoss", () => {
  it.each<[string, string, Case, number]>([
    ["Caboche-Kaboum", "mind-blown", {}, 200],
    ["Caboche-Kaboum below half its HP", "mind-blown", { caster: { currentHp: 120 } }, 120],
    ["Métalaser", "steel-beam", {}, 200],
    ["Métalaser with Tête de Roc", "steel-beam", { caster: { abilityId: "rock-head" } }, 200],
    ["Cognobidon", "belly-drum", { at: CASTER_TILE }, 200],
    ["Clone", "substitute", { at: CASTER_TILE }, 100],
    ["Queulonage", "shed-tail", { ally: {}, at: ALLY_TILE }, 200],
    ["Malédiction of a Ghost", "curse", { caster: GHOST }, 200],
    ["Souvenir", "memento", {}, 400],
    ["Tout ou Rien", "final-gambit", {}, 400],
    ["Destruction", "self-destruct", { at: CASTER_TILE }, 400],
    ["Souvenir on a foe in flight", "memento", { foe: IN_FLIGHT }, 400],
    ["Métalaser under Abri", "steel-beam", { foe: PROTECTED }, 200],
    ["Orbe Vie", "tackle", { caster: LIFE_ORB }, 40],
    ["Orbe Vie with a price", "mind-blown", { caster: LIFE_ORB }, 240],
    [
      "Orbe Vie finishing its holder",
      "mind-blown",
      { caster: { ...LIFE_ORB, currentHp: 240 } },
      240,
    ],
    ["Pied Voltige on a Ghost", "high-jump-kick", { foe: GHOST }, 200],
    ["Casque Brut left out", "steel-beam", { foe: { heldItemId: HeldItemId.RockyHelmet } }, 200],
  ])("tells what %s really costs", (_name, moveId, options, cost) => {
    expect(forecastOf(moveId, options)).toEqual({ min: cost, max: cost });
    expect(lossOf(moveId, options)).toBe(cost);
  });

  it.each<[string, string, Case]>([
    ["an ordinary attack", "tackle", {}],
    ["Garde Magik", "mind-blown", { caster: { abilityId: "magic-guard" } }],
    ["Tête de Roc on a recoil", "double-edge", { caster: { abilityId: "rock-head" } }],
    ["a recoil on an immune target", "double-edge", { foe: GHOST }],
    ["Tout ou Rien on an immune target", "final-gambit", { foe: GHOST }],
    ["Clone when it can't be paid", "substitute", { caster: { currentHp: 100 }, at: CASTER_TILE }],
    ["Souvenir under Abri", "memento", { foe: PROTECTED }],
    ["Tout ou Rien under Abri", "final-gambit", { foe: PROTECTED }],
    ["Tout ou Rien on a foe in flight", "final-gambit", { foe: IN_FLIGHT }],
    ["Damoclès under Abri", "double-edge", { foe: PROTECTED }],
    ["Destruction beside Moiteur", "self-destruct", { foe: DAMP, at: CASTER_TILE }],
    ["Explosion beside Moiteur", "explosion", { foe: DAMP, at: CASTER_TILE }],
    ["Explo-Brume beside Moiteur", "misty-explosion", { foe: DAMP, at: CASTER_TILE }],
    ["Caboche-Kaboum beside Moiteur", "mind-blown", { foe: DAMP }],
    ["Cognobidon at the top", "belly-drum", { caster: MAXED, at: CASTER_TILE }],
    ["Décharnement at the top", "fillet-away", { caster: MAXED, at: CASTER_TILE }],
    ["Queulonage on a Clone", "shed-tail", { ally: { substituteHp: 20 }, at: ALLY_TILE }],
    ["Malédiction on a cursed foe", "curse", { caster: GHOST, foe: volatile(StatusType.Cursed) }],
    ["Orbe Vie under Abri", "tackle", { caster: LIFE_ORB, foe: PROTECTED }],
    ["Malédiction of any other type", "curse", { at: CASTER_TILE }],
  ])("is null for %s", (_name, moveId, options) => {
    expect(forecastOf(moveId, options)).toBeNull();
    expect(lossOf(moveId, options)).toBe(0);
  });

  it.each([
    ["Souvenir", "memento", 400],
    ["Vœu Soin", "healing-wish", 400],
    ["Métalaser", "steel-beam", 200],
  ])("tells what %s costs on an empty tile", (_name, moveId, cost) => {
    expect(forecastOf(moveId, { at: EMPTY_TILE })).toEqual({ min: cost, max: cost });
    expect(lossOf(moveId, { at: EMPTY_TILE })).toBe(cost);
  });

  it.each([
    ["Ténacité", { activeDefense: { kind: DefensiveKind.Endure, appliedAtAction: 0 } }],
    ["Fermeté", { abilityId: "sturdy" }],
  ])("counts the HP that %s keeps out of the recoil", (_name, guard) => {
    const foe = { ...guard, currentHp: 12, maxHp: 12 };
    expect(forecastOf("double-edge", { foe })).toEqual({ min: 3, max: 3 });
    expect(lossOf("double-edge", { foe })).toBe(3);
  });

  it("writes nothing on the board", () => {
    const { engine, state } = setupMove("mind-blown", { foe: { abilityId: "disguise" } });
    const before = structuredClone(state);
    engine.previewUserHpLoss("caster", "mind-blown", FOE_TILE);
    expect(state).toEqual(before);
  });

  it("frames the recoil of Damoclès, down to the HP the target has left", () => {
    const forecast = forecastOf("double-edge");
    const loss = lossOf("double-edge");
    expect(loss).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(loss).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(forecastOf("double-edge", { foe: { currentHp: 9 } })).toEqual({ min: 3, max: 3 });
  });

  it("counts the recoil on a target that a berry heals by more than the hit", () => {
    const foe = { currentHp: 120, maxHp: 400, heldItemId: HeldItemId.SitrusBerry };
    const played = playMove("double-edge", { foe });

    expect(played.foe.currentHp).toBeGreaterThan(120);
    expect(played.caster.currentHp).toBeLessThan(400);
    expect(forecastOf("double-edge", { foe })).toEqual(
      forecastOf("double-edge", { foe: { ...foe, heldItemId: undefined } }),
    );
  });

  it.each([
    ["explosion", CASTER_TILE],
    ["mind-blown", FOE_TILE],
  ])("%s is foretold to do nothing beside a Moiteur already seen", (moveId, at) => {
    const effectivenessOn = (foe: Partial<PokemonInstance>) =>
      setupMove(moveId, { foe, at }).engine.estimateDamage("caster", moveId, "foe", at)
        ?.effectiveness;
    expect(effectivenessOn({ ...DAMP, revealedAbility: true })).toBe(0);
    expect(effectivenessOn(DAMP)).toBe(1);
  });
});
