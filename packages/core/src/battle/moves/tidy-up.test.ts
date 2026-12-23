import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { EntryHazardKind } from "../../enums/entry-hazard-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { CASTER_TILE, eventTypes, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Grand Nettoyage (tidy-up)", () => {
  it("clears Clones and traps on both sides within three tiles, and raises Attack and Speed", () => {
    const clone = { substituteHp: 100 };
    const { engine, state } = setupMove("tidy-up", {
      caster: clone,
      foe: clone,
      ally: { ...clone, position: { x: 5, y: 3 } },
    });
    state.entryHazards = [
      { kind: EntryHazardKind.StealthRock, tile: { x: 2, y: 5 }, layers: 1 },
      { kind: EntryHazardKind.Spikes, tile: { x: 5, y: 5 }, layers: 2 },
    ];
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "tidy-up",
      targetPosition: CASTER_TILE,
    });

    const clones = ["caster", "foe", "ally"].map((id) => state.pokemon.get(id)?.substituteHp);
    expect(clones).toEqual([undefined, undefined, 100]);
    expect(
      eventTypes(events).filter((type) => type === BattleEventType.SubstituteBroken),
    ).toHaveLength(2);
    expect(state.entryHazards.map(({ tile }) => tile)).toEqual([{ x: 5, y: 5 }]);
    const stages = state.pokemon.get("caster")?.statStages;
    expect(stages?.[StatName.Attack]).toBe(1);
    expect(stages?.[StatName.Speed]).toBe(1);
  });
});
