import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../enums/status-type";
import { playMove, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

type Mon = Partial<PokemonInstance>;

const damageOf = (moveId: string, foe: Mon, caster: Mon = {}) =>
  400 - playMove(moveId, { caster, foe }).foe.currentHp;

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Aroma-Voile (aroma-veil)", () => {
  it("keeps Tourmente away, as it does Provoc", () => {
    const tormented = (foe: Mon) =>
      playMove("torment", { foe }).foe.volatileStatuses.some(
        ({ type }) => type === StatusType.Tormented,
      );

    expect(tormented({})).toBe(true);
    expect(tormented({ abilityId: "aroma-veil" })).toBe(false);
  });
});

describe("Toison Épaisse (fur-coat)", () => {
  it.each(["tackle", "psyshock", "secret-sword"])("halves %s, which hits Defense", (moveId) => {
    const plain = damageOf(moveId, {});
    const coated = damageOf(moveId, { abilityId: "fur-coat" });

    expect(coated).toBeLessThanOrEqual(Math.ceil(plain / 2));
    expect(coated).toBeGreaterThan(0);
    expect(
      setupMove(moveId, { foe: { abilityId: "fur-coat" } }).engine.estimateDamage(
        "caster",
        moveId,
        "foe",
      )?.max,
    ).toBeLessThan(plain);
  });

  it("leaves a special blow alone", () => {
    expect(damageOf("ember", { abilityId: "fur-coat" })).toBe(damageOf("ember", {}));
  });
});

describe("Longue Portée (long-reach)", () => {
  const archer = { abilityId: "long-reach" };

  it("its blows are no contact at all: Boule de Poils does not soften them", () => {
    const { engine } = setupMove("tackle", { caster: archer });

    expect(engine.getEffectiveMove("caster", "tackle")?.flags?.contact).not.toBe(true);
    expect(damageOf("tackle", { abilityId: "fluffy" }, archer)).toBe(
      damageOf("tackle", {}, archer),
    );
    expect(damageOf("tackle", { abilityId: "fluffy" })).toBeLessThan(damageOf("tackle", {}));
  });

  it("neither Pico-Défense nor Peau Dure hurts the holder", () => {
    expect(
      playMove("tackle", { caster: archer, foe: { abilityId: "rough-skin" } }).caster.currentHp,
    ).toBe(400);
    const { engine, state } = setupMove("tackle", { caster: archer });
    const target = state.pokemon.get("foe") as PokemonInstance;
    expect(engine.suffersContactRetaliation("caster", "tackle", target)).toBe(false);
  });

  it("the AI does not fear Statik with it", () => {
    const provokes = (caster: Mon) => {
      const { engine, state } = setupMove("tackle", { caster, foe: { abilityId: "static" } });
      const striker = state.pokemon.get("caster");
      const target = state.pokemon.get("foe");
      const move = engine.getEffectiveMove("caster", "tackle");
      if (!striker || !target || !move) {
        throw new Error("missing");
      }
      return engine.provokes(striker, target, { ...move, flags: { contact: true } });
    };

    expect(provokes({})).toBe(true);
    expect(provokes(archer)).toBe(false);
  });
});
