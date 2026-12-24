import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { foreseenDamage, playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const NORMAL_FOE = { typeOverride: [PokemonType.Normal] };

function hit(
  moveId: string,
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance> = NORMAL_FOE,
): number {
  return foreseenDamage(playMove(moveId, { caster, foe }));
}

describe("Ogerpon's masks", () => {
  it.each([
    ["ogerpon-wellspring", PokemonType.Fire],
    ["ogerpon-hearthflame", PokemonType.Grass],
    ["ogerpon-cornerstone", PokemonType.Flying],
  ])("%s gives Massue Liane its own type", (definitionId, weakTo) => {
    const foe = { typeOverride: [weakTo] };
    const caster = { definitionId, typeOverride: [PokemonType.Normal] };
    expect(hit("ivy-cudgel", caster, foe)).toBeGreaterThan(1.8 * hit("ivy-cudgel", caster));
  });

  it("keeps Massue Liane Plante without a mask", () => {
    const caster = { definitionId: "ogerpon", typeOverride: [PokemonType.Normal] };
    const onWater = hit("ivy-cudgel", caster, { typeOverride: [PokemonType.Water] });
    expect(onWater).toBeGreaterThan(1.8 * hit("ivy-cudgel", caster));
  });

  it("raises every move of the masked Ogerpon by 20%, and nobody else's", () => {
    const masked = { definitionId: "ogerpon-wellspring", typeOverride: [PokemonType.Normal] };
    const bare = hit("body-slam", masked);
    const worn = hit("body-slam", { ...masked, heldItemId: HeldItemId.WellspringMask });
    expect(worn / bare).toBeCloseTo(1.2, 1);
    const other = { definitionId: "flareon", typeOverride: [PokemonType.Normal] };
    expect(hit("body-slam", { ...other, heldItemId: HeldItemId.WellspringMask })).toBe(
      hit("body-slam", other),
    );
  });
});

describe("Globe Adamant et Globe Perlé", () => {
  it.each([
    ["dialga-origin", HeldItemId.AdamantCrystal, "flash-cannon"],
    ["palkia-origin", HeldItemId.LustrousGlobe, "surf"],
  ])("%s keeps the bonus of its Orb", (definitionId, heldItemId, moveId) => {
    const dragon = hit("dragon-pulse", { definitionId, heldItemId });
    expect(dragon / hit("dragon-pulse", { definitionId })).toBeCloseTo(1.2, 1);
    const second = hit(moveId, { definitionId, heldItemId });
    expect(second / hit(moveId, { definitionId })).toBeCloseTo(1.2, 1);
    expect(hit("aura-sphere", { definitionId, heldItemId })).toBe(
      hit("aura-sphere", { definitionId }),
    );
  });
});

describe("Épée Rouillée", () => {
  it("leaves the Épée Rouillée on Zacian when Sabotage hits it", () => {
    const { foe, events } = playMove("knock-off", {
      foe: {
        definitionId: "zacian-crowned",
        heldItemId: HeldItemId.RustedSword,
        lockedHeldItemIds: [HeldItemId.RustedSword],
      },
    });
    expect(foe.heldItemId).toBe(HeldItemId.RustedSword);
    expect(events.some((event) => event.type === BattleEventType.ItemKnockedOff)).toBe(false);
  });
});
