import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { damageTo, playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** The foe, carrying `heldItemId`, takes `moveId`. */
function hitHolder(
  moveId: string,
  heldItemId: HeldItemId,
  abilityId: string | undefined,
  foe: Partial<PokemonInstance> = {},
) {
  return playMove(moveId, { foe: { heldItemId, abilityId, ...foe } });
}

describe("Mûrissement (ripen)", () => {
  it("doubles the HP given back by a healing berry", () => {
    const healed = (abilityId?: string) =>
      hitHolder("tackle", HeldItemId.SitrusBerry, abilityId, { currentHp: 150 }).foe.currentHp;
    expect(healed("ripen") - healed()).toBe(100);
  });

  it("doubles the stages given by a pinch berry", () => {
    const attack = (abilityId?: string) =>
      hitHolder("tackle", HeldItemId.LiechiBerry, abilityId, { currentHp: 90 }).foe.statStages
        .attack;
    expect(attack()).toBe(1);
    expect(attack("ripen")).toBe(2);
  });

  it("doubles the stages given by Baie Éka", () => {
    expect(hitHolder("tackle", HeldItemId.KeeBerry, "ripen").foe.statStages.defense).toBe(2);
  });

  it("quarters the damage of a softened hit instead of halving it", () => {
    const damage = (abilityId?: string) =>
      damageTo(
        hitHolder("flamethrower", HeldItemId.OccaBerry, abilityId, {
          typeOverride: [PokemonType.Grass],
        }).events,
        "foe",
      );
    expect(Math.abs(damage() - 2 * damage("ripen"))).toBeLessThanOrEqual(1);
  });

  it("doubles the damage Baie Jaboca sends back", () => {
    expect(damageTo(hitHolder("tackle", HeldItemId.JabocaBerry, undefined).events, "caster")).toBe(
      50,
    );
    expect(damageTo(hitHolder("tackle", HeldItemId.JabocaBerry, "ripen").events, "caster")).toBe(
      100,
    );
  });

  it("does nothing once suppressed", () => {
    const { foe } = hitHolder("tackle", HeldItemId.KeeBerry, "ripen", { abilitySuppressed: true });
    expect(foe.statStages.defense).toBe(1);
  });
});
