import { afterEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

/** Does the foe flinch once hit, every roll going the way of its attacker? */
function flinches(
  moveId: string,
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance>,
): boolean {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const played = playMove(moveId, { caster, foe });
  return played.foe.volatileStatuses.some(({ type }) => type === StatusType.Flinch);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("who never flinches", () => {
  it.each([
    ["Bluff", "fake-out", {}],
    ["Tête de Fer", "iron-head", {}],
    ["Roche Royale", "scratch", { heldItemId: HeldItemId.KingsRock }],
    ["Puanteur", "scratch", { abilityId: "stench" }],
  ])("%s doesn't scare a holder of Attention", (_label, moveId, caster) => {
    expect(flinches(moveId, caster, {})).toBe(true);
    expect(flinches(moveId, caster, { abilityId: "inner-focus" })).toBe(false);
  });

  it("scares a holder of Attention through Brise Moule", () => {
    const foe = { abilityId: "inner-focus" };

    expect(flinches("fake-out", { abilityId: "mold-breaker" }, foe)).toBe(true);
    expect(
      flinches("scratch", { abilityId: "mold-breaker", heldItemId: HeldItemId.KingsRock }, foe),
    ).toBe(true);
  });

  it.each([
    ["Écran Poudre", { abilityId: "shield-dust" }],
    ["Cape Obscure", { heldItemId: HeldItemId.CovertCloak }],
  ])("%s keeps off the fear of Roche Royale and Puanteur", (_label, foe) => {
    expect(flinches("scratch", { heldItemId: HeldItemId.KingsRock }, foe)).toBe(false);
    expect(flinches("scratch", { abilityId: "stench" }, foe)).toBe(false);
  });

  it.each([HeldItemId.KingsRock, HeldItemId.RazorFang])(
    "a Clone keeps off the fear of %s",
    (heldItemId) => {
      const behindClone = { substituteHp: 1000 };
      expect(flinches("scratch", { heldItemId }, behindClone)).toBe(false);
      expect(flinches("hyper-voice", { heldItemId }, behindClone)).toBe(true);
      expect(flinches("scratch", { heldItemId, abilityId: "infiltrator" }, behindClone)).toBe(true);
    },
  );

  it.each(["fake-out", "upper-hand"])("the sure fear of %s is a secondary effect", (moveId) => {
    const dust = { abilityId: "shield-dust" };
    const cloak = { heldItemId: HeldItemId.CovertCloak };
    const readied = { lastActedAtAction: 5, lastOffensiveActionAtAction: 5 };
    const scares = (caster: Partial<PokemonInstance>, foe: Partial<PokemonInstance>) =>
      flinches(moveId, caster, { ...readied, ...foe });

    expect(scares({}, {})).toBe(true);
    expect(scares({ abilityId: "serene-grace" }, {})).toBe(true);
    expect(scares({}, dust)).toBe(false);
    expect(scares({}, cloak)).toBe(false);
    expect(scares({ abilityId: "mold-breaker" }, dust)).toBe(true);
    expect(scares({ abilityId: "mold-breaker" }, cloak)).toBe(false);
    expect(scares({ abilityId: "sheer-force" }, {})).toBe(false);
  });

  it("Sans Limite trades the fear of Bluff for power", () => {
    const lossTo = (abilityId?: string) =>
      400 - playMove("fake-out", { caster: { abilityId } }).foe.currentHp;
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    expect(lossTo("sheer-force") / lossTo()).toBeGreaterThan(1.25);
  });
});
