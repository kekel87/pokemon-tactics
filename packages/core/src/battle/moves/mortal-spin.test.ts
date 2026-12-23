import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { EntryHazardKind } from "../../enums/entry-hazard-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { CASTER_TILE, eventTypes, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function spin(
  moveId: string,
  { caster = {}, foe = {} }: { caster?: Partial<PokemonInstance>; foe?: Partial<PokemonInstance> },
) {
  const { engine, state } = setupMove(moveId, {
    caster: {
      volatileStatuses: [
        { type: StatusType.Seeded, remainingTurns: -1, sourceId: "foe" },
        { type: StatusType.Trapped, remainingTurns: 3, damagePerTurn: 1 / 8 },
        { type: StatusType.Confused, remainingTurns: 3 },
      ],
      ...caster,
    },
    foe,
  });
  state.entryHazards = [{ kind: EntryHazardKind.Spikes, tile: { x: 2, y: 1 }, layers: 1 }];
  const { events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId,
    targetPosition: CASTER_TILE,
  });
  const mon = state.pokemon.get("caster");
  return {
    state,
    events,
    held: mon?.volatileStatuses.map(({ type }) => type),
    foe: state.pokemon.get("foe"),
  };
}

describe.each(["mortal-spin", "rapid-spin"])("freeing oneself with %s", (moveId) => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.6);
  });

  it("shakes off Vampigraine, the binding and the traps around, nothing else", () => {
    const { held, state } = spin(moveId, {});
    expect(held).toEqual([StatusType.Confused]);
    expect(state.entryHazards).toEqual([]);
  });

  it("does nothing for a user that falls on Peau Dure", () => {
    const { events, state } = spin(moveId, {
      caster: { currentHp: 5 },
      foe: { abilityId: "rough-skin" },
    });
    expect(state.pokemon.get("caster")?.currentHp).toBe(0);
    expect(eventTypes(events)).not.toContain(BattleEventType.StatusRemoved);
    expect(state.entryHazards).toHaveLength(1);
  });

  it("does not loosen Regard Noir", () => {
    const { held } = spin(moveId, {
      caster: {
        volatileStatuses: [{ type: StatusType.Trapped, remainingTurns: -1, sourceId: "foe" }],
      },
    });
    expect(held).toEqual([StatusType.Trapped]);
  });
});

describe("Toupie Éclat (mortal-spin)", () => {
  it("poisons every foe it hits", () => {
    expect(
      spin("mortal-spin", { caster: { volatileStatuses: [] } }).foe?.statusEffects[0]?.type,
    ).toBe(StatusType.Poisoned);
  });
});
