import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { Weather } from "../enums/weather";
import { setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

const TURNED_AWAY = { foe: Direction.East, ally: Direction.South };
const FACING_THE_CASTER = { foe: Direction.West, ally: Direction.North };

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** A blast around the caster hits two teammates; `guardian` covers the other one. HP the other loses. */
function lossBeside(
  guardian: "foe" | "ally",
  cover: Partial<PokemonInstance>,
  { moveId = "earthquake", weather = Weather.None as Weather } = {},
): number {
  const covered = guardian === "foe" ? "ally" : "foe";
  const { engine, state } = setupMove(moveId, {
    [guardian]: { playerId: PlayerId.Player2, orientation: TURNED_AWAY[guardian] },
    [covered]: { playerId: PlayerId.Player2, orientation: FACING_THE_CASTER[covered] },
  });
  Object.assign(state.pokemon.get(guardian) ?? {}, cover);
  state.weather = weather;
  state.weatherTurnsRemaining = 5;
  const { success } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: { x: 2, y: 2 },
  });
  expect(success).toBe(true);
  const mon = state.pokemon.get(covered);
  return mon ? mon.maxHp - mon.currentHp : Number.NaN;
}

describe.each(["foe", "ally"] as const)(
  "a guardian (%s) knocked out by the move it covers",
  (id) => {
    it("Garde Amie still softens the hit on its ally", () => {
      const cover = { abilityId: "friend-guard" };
      const whileStanding = lossBeside(id, cover);

      expect(lossBeside(id, { ...cover, currentHp: 1 })).toBe(whileStanding);
      expect(whileStanding).toBeLessThan(lossBeside(id, {}));
    });

    it("Garde Large still stops the hit on its ally", () => {
      const activeDefense = { kind: DefensiveKind.WideGuard, appliedAtAction: 0 };

      expect(lossBeside(id, {})).toBeGreaterThan(0);
      expect(lossBeside(id, { activeDefense, currentHp: 1 })).toBe(0);
    });

    it("Don Floral still softens the hit on its ally", () => {
      const cover = { abilityId: "flower-gift" };
      const move = { moveId: "discharge", weather: Weather.Sun };
      const whileStanding = lossBeside(id, cover, move);

      expect(lossBeside(id, { ...cover, currentHp: 1 }, move)).toBe(whileStanding);
      expect(whileStanding).toBeLessThan(lossBeside(id, {}, move));
    });
  },
);
