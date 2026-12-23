import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PokemonType } from "../../enums/pokemon-type";
import { CASTER_TILE, damageTo, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Synchropeine (synchronoise)", () => {
  it("only hits a target sharing a type with the user, and the forecast agrees", () => {
    const caster = { typeOverride: [PokemonType.Psychic] };
    const shared = playMove("synchronoise", {
      caster,
      foe: { typeOverride: [PokemonType.Psychic, PokemonType.Fire] },
      at: CASTER_TILE,
    });
    const stranger = playMove("synchronoise", {
      caster,
      foe: { typeOverride: [PokemonType.Fire] },
      at: CASTER_TILE,
    });

    expect(damageTo(shared.events, "foe")).toBeGreaterThan(0);
    expect(damageTo(stranger.events, "foe")).toBe(0);
    expect(shared.engine.estimateDamage("caster", "synchronoise", "foe")?.max).toBeGreaterThan(0);
    expect(stranger.engine.estimateDamage("caster", "synchronoise", "foe")?.max).toBe(0);
    expect(shared.engine.isMoveWastedOn("caster", "synchronoise", "foe", true)).toBe(false);
    expect(stranger.engine.isMoveWastedOn("caster", "synchronoise", "foe", true)).toBe(true);
  });
});
