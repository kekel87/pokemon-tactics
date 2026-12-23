import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { AuraKind } from "../../enums/aura-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { Direction } from "../../enums/direction";
import { PlayerId } from "../../enums/player-id";
import { eventTypes, FOE_TILE, setupMove } from "../../testing";
import type { BattleState } from "../../types/battle-state";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function play(prepare: (state: BattleState) => void) {
  const { engine, state } = setupMove("court-change", { foe: { substituteHp: 100 } });
  prepare(state);
  const { events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "court-change",
    targetPosition: FOE_TILE,
  });
  return { state, events };
}

const aura = (kind: AuraKind, casterPokemonId: string, remainingRounds: number) => ({
  kind,
  casterPokemonId,
  remainingRounds,
  postedAtAction: 0,
});

describe("Change-Côté (court-change)", () => {
  it("trades screens and veils with the target, the turns left included, past its Clone", () => {
    const { state, events } = play((board) => {
      board.auras = [
        aura(AuraKind.Reflect, "foe", 4),
        aura(AuraKind.Safeguard, "foe", 2),
        aura(AuraKind.Mist, "caster", 3),
        aura(AuraKind.Reflect, "caster", 1),
      ];
    });

    expect(state.auras).toEqual([
      aura(AuraKind.Reflect, "caster", 4),
      aura(AuraKind.Safeguard, "caster", 2),
      aura(AuraKind.Mist, "foe", 3),
      aura(AuraKind.Reflect, "foe", 1),
    ]);
    expect(events).toContainEqual({
      type: BattleEventType.AuraPosted,
      casterId: "caster",
      kind: AuraKind.Safeguard,
      durationRounds: 2,
    });
  });

  it("turns Vent Arrière around for the turns it had left", () => {
    const { state } = play((board) => {
      board.tailwind = { direction: Direction.North, remainingTurns: 3, setterPokemonId: "foe" };
    });

    expect(state.tailwind).toEqual({
      direction: Direction.South,
      remainingTurns: 3,
      setterPokemonId: "foe",
    });
  });

  it("fails with nothing to trade", () => {
    expect(eventTypes(play(() => undefined).events)).toContain(BattleEventType.MoveFailed);
  });
});
