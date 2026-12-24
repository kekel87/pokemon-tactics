import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CASTER_TILE, playMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.05);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(["propeller-tail", "stalwart"])("Propulseur, Nerfs d'Acier: %s", (abilityId) => {
  it.each(["follow-me", "rage-powder"])("does not turn to %s", (moveId) => {
    const orientation = (foe: Partial<PokemonInstance>) =>
      playMove(moveId, { foe: { orientation: "east", ...foe }, at: CASTER_TILE }).foe.orientation;

    expect(orientation({})).toBe("west");
    expect(orientation({ abilityId })).toBe("east");
  });
});
