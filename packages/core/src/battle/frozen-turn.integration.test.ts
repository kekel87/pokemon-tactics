import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { FOE_TILE, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function nextTurnFrozen(moveIds: string[], overrides: Partial<PokemonInstance> = {}) {
  const { engine, state } = setupMove("tackle", {
    foe: {
      moveIds,
      statusEffects: [{ type: StatusType.Frozen, remainingTurns: null }],
      ...overrides,
    },
  });
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: "caster",
    direction: Direction.East,
  });
  const frozen = state.pokemon.get("foe");
  const other = state.pokemon.get("caster");
  if (!frozen || !other) {
    throw new Error("a mon is missing");
  }
  return { engine, state, frozen, other };
}

describe("the turn of a frozen mon", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is lost without a move that thaws", () => {
    expect(nextTurnFrozen(["tackle", "ember"]).state.activePokemonId).toBe("caster");
  });

  it("is kept for the moves that thaw alone, without a step", () => {
    const { engine, state } = nextTurnFrozen(["tackle", "ember", "flame-wheel"]);
    const actions = engine.getLegalActions(PlayerId.Player2);
    expect(state.activePokemonId).toBe("foe");
    expect(
      new Set(
        actions.map((action) => (action.kind === ActionKind.UseMove ? action.moveId : action.kind)),
      ),
    ).toEqual(new Set(["flame-wheel", ActionKind.EndTurn]));
  });

  it("thaws the mon as it strikes", () => {
    const { engine, frozen, other } = nextTurnFrozen(["flame-wheel"]);
    const result = engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "flame-wheel",
      targetPosition: other.position,
    });
    expect(result.success).toBe(true);
    expect(frozen.statusEffects).toHaveLength(0);
    expect(other.currentHp).toBeLessThan(other.maxHp);
  });

  it("refuses any other move", () => {
    const { engine, frozen } = nextTurnFrozen(["flame-wheel", "tackle"]);
    const result = engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "tackle",
      targetPosition: { x: FOE_TILE.x - 1, y: FOE_TILE.y },
    });
    expect(result.success).toBe(false);
    expect(frozen.statusEffects).toHaveLength(1);
  });

  it.each([
    ["bound to another move", { lockedMoveId: "tackle", heldItemId: HeldItemId.ChoiceBand }],
    ["recharging", { recharging: true }],
    ["in the middle of a rampage", { lockInMoveId: "tackle", lockInTurnsRemaining: 2 }],
    [
      "kept from its only way out",
      {
        volatileStatuses: [{ type: StatusType.Disabled, remainingTurns: 3, moveId: "flame-wheel" }],
      },
    ],
  ])("is lost when %s", (_label, overrides) => {
    const { state } = nextTurnFrozen(["flame-wheel", "tackle"], overrides);
    expect(state.activePokemonId).toBe("caster");
  });

  it("is lost to a Flamme Ultime its user is no Fire type for", () => {
    expect(nextTurnFrozen(["burn-up"]).state.activePokemonId).toBe("caster");
    const fire = { typeOverride: [PokemonType.Fire] };
    expect(nextTurnFrozen(["burn-up"], fire).state.activePokemonId).toBe("foe");
  });

  it("is lost to love all the same", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.4);
    const { state } = nextTurnFrozen(["flame-wheel"], {
      volatileStatuses: [{ type: StatusType.Infatuated, remainingTurns: -1, sourceId: "caster" }],
    });
    expect(state.activePokemonId).toBe("caster");
  });
});
