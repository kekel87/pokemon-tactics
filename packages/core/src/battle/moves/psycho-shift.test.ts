import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";

const paralyzed = () => ({ statusEffects: [{ type: StatusType.Paralyzed, remainingTurns: null }] });

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Échange Psy (psycho-shift)", () => {
  it("hands the status over", () => {
    const { caster, foe } = playMove("psycho-shift", { caster: { ...paralyzed() } });

    expect(caster.statusEffects).toEqual([]);
    expect(foe.statusEffects.map((status) => status.type)).toEqual([StatusType.Paralyzed]);
  });

  it("keeps the status when the target is immune", () => {
    const { caster, foe } = playMove("psycho-shift", {
      caster: { ...paralyzed() },
      foe: { typeOverride: [PokemonType.Electric] },
    });

    expect(caster.statusEffects).toHaveLength(1);
    expect(foe.statusEffects).toEqual([]);
  });
});
