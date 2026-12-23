import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { CASTER_TILE, endTurnsUntil, playMove, selectableMoves } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MOVES = ["tackle", "ember"];
const stubborn = { abilityId: "gorilla-tactics", moveIds: MOVES };
const banded = { heldItemId: HeldItemId.ChoiceBand, moveIds: MOVES };

/** The locked caster's moves once the foe has answered with `moveId`. */
function movesAfter(
  moveId: string,
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance> = {},
  at = CASTER_TILE,
) {
  const battle = playMove("tackle", { caster, foe: { moveIds: [moveId], ...foe } });
  endTurnsUntil(battle, "foe");
  const answer = battle.engine.submitAction(PlayerId.Player2, {
    kind: ActionKind.UseMove,
    pokemonId: "foe",
    moveId,
    targetPosition: at,
  });
  expect(answer.success).toBe(true);
  endTurnsUntil(battle, "caster");
  return selectableMoves(battle);
}

describe("the lock of Entêtement", () => {
  it("holds as long as the talent does", () => {
    expect(movesAfter("growl", stubborn)).toEqual(new Set(["tackle"]));
  });

  it("goes with the talent", () => {
    for (const moveId of ["gastro-acid", "worry-seed", "skill-swap"]) {
      expect([moveId, movesAfter(moveId, stubborn)]).toEqual([moveId, new Set(MOVES)]);
    }
  });

  it("goes for good under Gaz Inhibiteur", () => {
    const battle = playMove("tackle", { caster: stubborn, foe: { position: { x: 3, y: 2 } } });
    const { foe } = battle;
    foe.abilityId = "neutralizing-gas";
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(MOVES));
    foe.abilityId = "run-away";
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(MOVES));
  });
});

describe("the lock of a Choice item", () => {
  it("holds as long as the item does", () => {
    expect(movesAfter("growl", banded)).toEqual(new Set(["tackle"]));
  });

  it("goes with the item", () => {
    for (const moveId of ["knock-off", "thief", "trick"]) {
      expect([moveId, movesAfter(moveId, banded)]).toEqual([moveId, new Set(MOVES)]);
    }
  });

  it("stays when Tour de Magie trades it for another one", () => {
    const foe = { heldItemId: HeldItemId.ChoiceScarf };
    expect(movesAfter("trick", banded, foe)).toEqual(new Set(["tackle"]));
  });

  it("is only suspended in a Zone Magique", () => {
    const battle = playMove("tackle", { caster: banded, foe: { moveIds: ["magic-room"] } });
    endTurnsUntil(battle, "foe");
    const room = battle.engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: "foe",
      moveId: "magic-room",
      targetPosition: battle.foe.position,
    });
    expect(room.success).toBe(true);
    endTurnsUntil(battle, "caster");
    expect(selectableMoves(battle)).toEqual(new Set(MOVES));
    battle.state.fieldGlobalZones = [];
    expect(selectableMoves(battle)).toEqual(new Set(["tackle"]));
  });
});
