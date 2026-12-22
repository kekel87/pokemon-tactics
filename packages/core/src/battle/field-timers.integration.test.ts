import { describe, expect, it } from "vitest";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldGlobalKind } from "../enums/field-global-kind";
import { StatusType } from "../enums/status-type";
import { CASTER_TILE, endActiveTurn, playMove } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postFieldGlobalZone } from "./field-global-system";

/** End turns until `type` is emitted; returns it with the number of turns the caster ended. */
function waitFor(battle: ReturnType<typeof playMove>, type: BattleEventType) {
  const events: BattleEvent[] = [];
  battle.engine.on(type, (event) => events.push(event));
  let casterTurns = 0;
  let foeTurns = 0;
  for (let turn = 0; turn < 40 && events.length === 0; turn++) {
    if (battle.state.activePokemonId === "caster") {
      casterTurns++;
    } else if (battle.state.activePokemonId === "foe") {
      foeTurns++;
    }
    endActiveTurn(battle.engine);
  }
  return { events, casterTurns, foeTurns };
}

/** Faints at the end of its own turn, once its move is played. */
const dyingOfSeed: Partial<PokemonInstance> = {
  currentHp: 1,
  volatileStatuses: [{ type: StatusType.Seeded, remainingTurns: -1, sourceId: "foe" }],
};

const tailwind = (caster: Partial<PokemonInstance> = {}) =>
  playMove("tailwind", { caster, ally: {}, at: { x: 2, y: 1 } });

describe("Vent Arrière duration", () => {
  it("drops after five turns of its user", () => {
    const battle = tailwind();

    const { events, casterTurns } = waitFor(battle, BattleEventType.TailwindEnded);

    expect(events).toEqual([{ type: BattleEventType.TailwindEnded, casterId: "caster" }]);
    expect(casterTurns).toBe(5);
    expect(battle.state.tailwind).toBeUndefined();
  });

  it("still drops when its user has fainted", () => {
    const battle = tailwind(dyingOfSeed);
    const { events, foeTurns } = waitFor(battle, BattleEventType.TailwindEnded);

    expect(battle.caster.currentHp).toBe(0);
    expect(events).toEqual([{ type: BattleEventType.TailwindEnded, casterId: "caster" }]);
    // The wind had four turns left: its user's missed turns still count, once each.
    expect(foeTurns).toBe(4);
  });
});

describe("field zone duration", () => {
  const cast = (moveId: string, caster: Partial<PokemonInstance> = {}) =>
    playMove(moveId, { caster, ally: {}, at: CASTER_TILE });

  it.each([
    ["gravity", FieldGlobalKind.Gravity],
    ["magic-room", FieldGlobalKind.MagicRoom],
    ["water-sport", FieldGlobalKind.WaterSport],
  ])("ends %s after five turns of its user", (moveId, kind) => {
    const battle = cast(moveId);

    const { events, casterTurns } = waitFor(battle, BattleEventType.FieldGlobalExpired);

    expect(events).toEqual([
      { type: BattleEventType.FieldGlobalExpired, casterId: "caster", kind },
    ]);
    expect(casterTurns).toBe(5);
    expect(battle.state.fieldGlobalZones).toEqual([]);
  });

  it("ends once its user has fainted too", () => {
    const battle = cast("gravity", dyingOfSeed);
    const { events } = waitFor(battle, BattleEventType.FieldGlobalExpired);

    expect(battle.caster.currentHp).toBe(0);
    expect(events).toHaveLength(1);
    expect(battle.state.fieldGlobalZones).toEqual([]);
  });

  it("counts each zone down on its own user's turns", () => {
    const battle = cast("gravity");
    postFieldGlobalZone(battle.state, battle.foe, FieldGlobalKind.MagicRoom);
    const turnsLeft = () =>
      Object.fromEntries(
        battle.state.fieldGlobalZones.map((zone) => [zone.casterId, zone.remainingTurns]),
      );

    endActiveTurn(battle.engine);

    expect(turnsLeft()).toEqual({ caster: 4, foe: 5 });
  });
});
