import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Cadeau (present)", () => {
  it("hits harder on a rarer draw and heals on the last one", () => {
    // 0.3 : puissance 40 ; 0.75 : 120 ; 0.85 : soin.
    const small = playMove("present");
    vi.spyOn(Math, "random").mockReturnValue(0.75);
    const large = playMove("present");
    vi.spyOn(Math, "random").mockReturnValue(0.85);
    const heal = playMove("present", { foe: { currentHp: 100 } });

    expect(damageTo(small.events, "foe")).toBeGreaterThan(0);
    expect(damageTo(large.events, "foe")).toBeGreaterThan(2 * damageTo(small.events, "foe"));
    expect(heal.foe.currentHp).toBe(200);
  });

  it("does nothing to a Ghost", () => {
    const { foe } = playMove("present", { foe: { typeOverride: [PokemonType.Ghost] } });

    expect(foe.currentHp).toBe(400);
  });
});
