import { describe, expect, it } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { Weather } from "../enums/weather";
import { buildMoveRegistry, setupMove } from "../testing";
import type { AiCapabilities } from "../types/ai-capabilities";
import type { PokemonInstance } from "../types/pokemon-instance";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { weatherAdvantage } from "./weather-advantage";

function advantage(
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance>,
  options: { standing?: Weather; capabilities?: AiCapabilities } = {},
): number {
  const { engine, state } = setupMove("sunny-day", { caster, foe });
  const setter = state.pokemon.get("caster");
  if (!setter) {
    throw new Error("missing caster");
  }
  state.weather = options.standing ?? Weather.None;
  return weatherAdvantage(
    Weather.Sun,
    setter,
    state,
    buildMoveRegistry(),
    engine,
    options.capabilities ?? HARD_PROFILE.capabilities,
  );
}

describe("weatherAdvantage", () => {
  it("values the sun for a Fire attacker", () => {
    expect(advantage({ moveIds: ["sunny-day", "ember"] }, { moveIds: ["tackle"] })).toBeGreaterThan(
      0,
    );
  });

  it("values the sun for Hydrovapeur, not for another Water move", () => {
    const foe = { moveIds: ["tackle"] };
    expect(advantage({ moveIds: ["hydro-steam"] }, foe)).toBeGreaterThan(0);
    expect(advantage({ moveIds: ["water-gun"] }, foe)).toBeLessThan(0);
  });

  it("refuses a weather that serves the foe as much as us, or more", () => {
    expect(advantage({ moveIds: ["ember"] }, { moveIds: ["ember"] })).toBe(0);
    expect(advantage({ moveIds: ["tackle"] }, { moveIds: ["ember"] })).toBeLessThan(0);
  });

  it("changes nothing when that weather already stands", () => {
    expect(advantage({ moveIds: ["ember"] }, {}, { standing: Weather.Sun })).toBe(0);
  });

  it("counts a foe's ability only for a level that knows it", () => {
    const foe = { moveIds: ["tackle"], abilityId: "chlorophyll" };
    const caster = { moveIds: ["ember"] };
    expect(advantage(caster, foe)).toBe(0);
    expect(advantage(caster, foe, { capabilities: MEDIUM_PROFILE.capabilities })).toBe(1);
  });

  it("deducts what the standing weather already brings", () => {
    const caster = { moveIds: ["ember", "water-gun"] };
    expect(advantage(caster, { moveIds: ["tackle"] })).toBeGreaterThan(0);
    expect(advantage(caster, { moveIds: ["tackle"] }, { standing: Weather.Rain })).toBe(0);
  });

  it.each([
    ["solar-power", 0.5],
    ["dry-skin", -0.5],
    ["flower-gift", 1],
    ["harvest", 0.5],
  ])("counts what the sun is worth to %s, a Parapluie Solide in hand", (abilityId, bare) => {
    const holder = { moveIds: ["tackle"], abilityId };
    const foe = { moveIds: ["tackle"] };
    const heldItemId = HeldItemId.UtilityUmbrella;
    expect(advantage(holder, foe)).toBeCloseTo(bare);
    expect(advantage({ ...holder, heldItemId }, foe)).toBeCloseTo(
      abilityId === "harvest" ? bare : 0,
    );
  });

  it("spares a holder of Lunettes Filtre the cost of a sandstorm", () => {
    const tackle = { moveIds: ["tackle"] };
    const goggles = { ...tackle, heldItemId: HeldItemId.SafetyGoggles };
    // The sun ends a sandstorm that only hurts the side without the goggles.
    expect(advantage(tackle, goggles, { standing: Weather.Sandstorm })).toBeGreaterThan(0);
    expect(advantage(goggles, goggles, { standing: Weather.Sandstorm })).toBe(0);
  });

  it("is worth nothing under a foe's Ciel Gris", () => {
    const foe = { moveIds: ["tackle"], abilityId: "cloud-nine" };
    expect(advantage({ moveIds: ["ember"] }, foe)).toBe(0);
  });
});
