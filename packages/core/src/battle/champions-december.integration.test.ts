import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import {
  CASTER_TILE,
  endTurnsUntil,
  foreseenDamage,
  megaHolderTraits,
  playMove,
  setupMove,
} from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { clearVolatileState } from "./clear-volatile-state";
import { effectiveAbilityId } from "./effective-ability";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Torche (flash-fire)", () => {
  const ratio = (caster: Partial<PokemonInstance>, moveId = "ember") =>
    foreseenDamage(playMove(moveId, { caster })) /
    foreseenDamage(playMove(moveId, { caster: { ...caster, hasAbsorbedFire: undefined } }));

  it("is lit by a Fire move only, and goes out on a K.O.", () => {
    const { foe } = playMove("ember", { foe: { abilityId: "flash-fire" } });
    expect(foe.currentHp).toBe(foe.maxHp);
    expect(foe.hasAbsorbedFire).toBe(true);
    clearVolatileState(foe);
    expect(foe.hasAbsorbedFire).toBeUndefined();

    const doused = playMove("water-gun", { foe: { abilityId: "flash-fire" } }).foe;
    expect(doused.hasAbsorbedFire).toBeUndefined();
  });

  it.each<[string, Partial<PokemonInstance>]>([
    ["its holder", { abilityId: "flash-fire" }],
    ["one that Suc Digestif silenced", { abilityId: "flash-fire", abilitySuppressed: true }],
    ["one that Échange gave another", { abilityId: "flash-fire", abilityIdOverride: "levitate" }],
  ])("strengthens the Fire moves of %s", (_, caster) => {
    const lit = { ...caster, hasAbsorbedFire: true };
    expect(ratio(lit)).toBeGreaterThan(1.4);
    expect(ratio(lit)).toBeLessThan(1.6);
    expect(ratio(lit, "tackle")).toBe(1);
  });

  it("gives nothing to who receives the ability without having taken a Fire move in", () => {
    const received = { abilityId: "overgrow", abilityIdOverride: "flash-fire" };
    const damage = (caster: Partial<PokemonInstance>) =>
      foreseenDamage(playMove("ember", { caster }));
    expect(damage({ ...received, abilityFirstTriggered: true })).toBe(damage(received));
  });

  it("stays lit through the Mega Evolution of Démolosse", () => {
    const houndoom = megaHolderTraits("houndoom", HeldItemId.Houndoominite, {
      abilityId: "flash-fire",
    });
    const battle = playMove("ember", {
      caster: { moveIds: ["ember"] },
      foe: { ...houndoom, moveIds: ["ember"] },
    });
    endTurnsUntil(battle, "foe");
    battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.MegaEvolve,
      pokemonId: "foe",
    });
    expect(effectiveAbilityId(battle.foe)).toBe("solar-power");
    expect(battle.foe.hasAbsorbedFire).toBe(true);

    const preview = () => battle.engine.previewMove("foe", "ember", "caster", CASTER_TILE);
    const lit = preview()?.damage?.max ?? 0;
    battle.foe.hasAbsorbedFire = undefined;
    expect(lit).toBeGreaterThan(1.4 * (preview()?.damage?.max ?? Number.NaN));
  });
});

describe("Nerfs d'Acier (stalwart)", () => {
  const stalwart = { abilityId: "stalwart" };

  it("strikes past a Clone, status moves included", () => {
    const struck = playMove("tackle", { caster: stalwart, foe: { substituteHp: 100 } });
    expect(foreseenDamage(struck)).toBeGreaterThan(0);
    expect(struck.foe.currentHp).toBeLessThan(struck.foe.maxHp);
    expect(struck.foe.substituteHp).toBe(100);

    const { foe } = playMove("thunder-wave", { caster: stalwart, foe: { substituteHp: 100 } });
    expect(foe.statusEffects.map(({ type }) => type)).toEqual([StatusType.Paralyzed]);
  });

  it("does not go past Protection, unlike Infiltration", () => {
    const behindReflect = (abilityId: string) => {
      const battle = setupMove("reflect", {
        caster: { moveIds: ["reflect"] },
        foe: { abilityId, moveIds: ["tackle"] },
      });
      battle.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "reflect",
        targetPosition: CASTER_TILE,
      });
      endTurnsUntil(battle, "foe");
      return battle.engine.previewMove("foe", "tackle", "caster", CASTER_TILE)?.damage?.max ?? 0;
    };
    expect(behindReflect("stalwart")).toBe(behindReflect("overgrow"));
    expect(behindReflect("infiltrator")).toBeGreaterThan(behindReflect("stalwart"));
  });
});

describe("Éboulement (rock-slide)", () => {
  const flinches = (luck: number, foe: Partial<PokemonInstance> = {}) => {
    vi.spyOn(Math, "random").mockReturnValue(luck);
    return playMove("rock-slide", { foe }).foe.volatileStatuses.some(
      ({ type }) => type === StatusType.Flinch,
    );
  };

  it("makes its target flinch 20% of the time", () => {
    expect(flinches(0.19)).toBe(true);
    expect(flinches(0.21)).toBe(false);
  });

  it("does not make a holder of Attention flinch", () => {
    expect(flinches(0.19, { abilityId: "inner-focus" })).toBe(false);
  });
});
