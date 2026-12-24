import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleEventType } from "../../enums/battle-event-type";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const flinches = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Flinch);

describe("Écrous d'Poing (double-iron-bash)", () => {
  it("strikes twice and may make the foe flinch", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.2);
    const { events, foe } = playMove("double-iron-bash");

    expect(events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.MultiHitComplete, totalHits: 2 }),
    );
    expect(flinches(foe)).toBe(true);
  });

  it("leaves the foe its nerve on an unlucky roll", () => {
    expect(flinches(playMove("double-iron-bash").foe)).toBe(false);
  });
});
