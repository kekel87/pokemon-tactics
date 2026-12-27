import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { damageTo, endActiveTurn, FOE_TILE, setupMove } from "../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const PLEDGES = ["fire-pledge", "grass-pledge", "water-pledge"];
const OTHER_PAIRS = PLEDGES.flatMap((moveId) =>
  PLEDGES.filter((previous) => previous !== moveId).map((previous) => ({ previous, moveId })),
);

function powerAfter(moveId: string, previous: string | undefined, team: PlayerId) {
  const { engine, state } = setupMove(moveId);
  state.lastTeamActionMoveId = previous === undefined ? {} : { [team]: previous };
  return engine.estimateDamage("caster", moveId, "foe")?.resolvedPower;
}

describe("two different pledges in a row", () => {
  it.each(OTHER_PAIRS)("$moveId has 150 power right after $previous", ({ previous, moveId }) => {
    expect(powerAfter(moveId, previous, PlayerId.Player1)).toBe(150);
  });

  it.each(PLEDGES)("%s keeps its 80 power without another pledge just before", (moveId) => {
    expect(powerAfter(moveId, undefined, PlayerId.Player1)).toBe(80);
    expect(powerAfter(moveId, moveId, PlayerId.Player1)).toBe(80);
    expect(powerAfter(moveId, "tackle", PlayerId.Player1)).toBe(80);
  });

  it("doesn't combine with a pledge of the other team", () => {
    expect(powerAfter("fire-pledge", "grass-pledge", PlayerId.Player2)).toBe(80);
  });

  it("combines with an ally's pledge, for the damage the forecast promised", () => {
    const { engine, state } = setupMove("water-pledge", {
      ally: { moveIds: ["fire-pledge"] },
    });
    const alone = engine.estimateDamage("ally", "fire-pledge", "foe");
    expect(alone?.resolvedPower).toBe(80);

    const strike = (pokemonId: string, moveId: string) =>
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId,
        moveId,
        targetPosition: FOE_TILE,
      });

    expect(strike("caster", "water-pledge").success).toBe(true);
    endActiveTurn(engine);
    while (state.activePokemonId !== "ally") {
      endActiveTurn(engine);
    }

    const forecast = engine.estimateDamage("ally", "fire-pledge", "foe");
    expect(forecast?.resolvedPower).toBe(150);
    const dealt = damageTo(strike("ally", "fire-pledge").events, "foe");
    expect(dealt).toBeGreaterThanOrEqual(forecast?.min ?? Number.POSITIVE_INFINITY);
    expect(dealt).toBeLessThanOrEqual(forecast?.max ?? 0);
    expect(dealt).toBeGreaterThan(alone?.max ?? Number.POSITIVE_INFINITY);
  });

  it("counts the action its user fainted on", () => {
    const memoryAfterFainting = (moveId: string) => {
      const { engine, state } = setupMove(moveId, {
        caster: { currentHp: 1, heldItemId: HeldItemId.LifeOrb },
        ally: { moveIds: ["fire-pledge"] },
      });
      state.lastTeamActionMoveId = { [PlayerId.Player1]: "water-pledge" };
      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId,
        targetPosition: FOE_TILE,
      });
      expect(state.pokemon.get("caster")?.currentHp).toBe(0);
      return engine.estimateDamage("ally", "fire-pledge", "foe")?.resolvedPower;
    };

    expect(memoryAfterFainting("grass-pledge")).toBe(150);
    expect(memoryAfterFainting("memento")).toBe(80);
  });
});
