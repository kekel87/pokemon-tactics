import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, setupMove } from "../testing";

function stepAndBack(kind: EntryHazardKind, types?: PokemonType[]) {
  const { engine, state } = setupMove("tackle", {
    caster: types ? { typeOverride: types } : {},
  });
  const caster = state.pokemon.get("caster");
  if (!caster) {
    throw new Error("no caster on the board");
  }
  state.entryHazards = [{ kind, tile: ALLY_TILE, layers: 1 }];
  const before = structuredClone(caster);
  const step = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.Move,
    pokemonId: "caster",
    path: [ALLY_TILE],
  });
  const during = structuredClone(caster);
  const trapsDuring = state.entryHazards.length;
  engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
  return { engine, state, caster, before, during, trapsDuring, hasStepped: step.success };
}

describe("undoing a step into a trap", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    EntryHazardKind.Spikes,
    EntryHazardKind.StealthRock,
    EntryHazardKind.ToxicSpikes,
    EntryHazardKind.StickyWeb,
  ])("gives back all that %s took", (kind) => {
    const { caster, before, during, hasStepped } = stepAndBack(kind);
    expect(hasStepped).toBe(true);
    const cost = ({ currentHp, statusEffects, statStages }: typeof before) => ({
      currentHp,
      statusEffects,
      statStages,
    });
    expect(cost(during)).not.toEqual(cost(before));
    expect(caster).toEqual(before);
    expect(caster.position).toEqual(CASTER_TILE);
  });

  it("puts back the Pics Toxik a Poison type had absorbed", () => {
    const { state, trapsDuring } = stepAndBack(EntryHazardKind.ToxicSpikes, [PokemonType.Poison]);
    expect(trapsDuring).toBe(0);
    expect(state.entryHazards).toHaveLength(1);
  });

  it("takes the same toll when the step is walked again", () => {
    const { engine, caster, during } = stepAndBack(EntryHazardKind.Spikes);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [ALLY_TILE],
    });
    expect(caster.currentHp).toBe(during.currentHp);
  });

  it.each(["skull-bash", "solar-beam", "dig"])("is over once %s winds up", (moveId) => {
    const { engine, state } = setupMove(moveId);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [ALLY_TILE],
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: ALLY_TILE,
    });
    const undone = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: "caster",
    });
    expect(undone.success).toBe(false);
    expect(state.pokemon.get("caster")?.chargingMove?.moveId).toBe(moveId);
  });

  it("holds again the foe the step had let go", () => {
    const { engine, state } = setupMove("tackle", {
      foe: {
        volatileStatuses: [
          {
            type: StatusType.Trapped,
            remainingTurns: -1,
            sourceId: "caster",
          },
        ],
      },
    });
    const isHeld = () =>
      state.pokemon.get("foe")?.volatileStatuses.some(({ type }) => type === StatusType.Trapped);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    const isHeldFromAfar = isHeld();
    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(isHeldFromAfar).toBe(false);
    expect(isHeld()).toBe(true);
  });

  it("finds its neighbours as free as they were once their trapper was thrown back", () => {
    const { engine, state } = setupMove("dragon-tail", { foe: { abilityId: "arena-trap" } });
    const caster = state.pokemon.get("caster");
    expect(caster?.arenaTrapped).toBe(true);
    const { events } = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "dragon-tail",
      targetPosition: FOE_TILE,
    });
    expect(events).toContainEqual({ type: BattleEventType.ArenaReleased, pokemonId: "caster" });
    const before = structuredClone(caster);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    engine.submitAction(PlayerId.Player1, { kind: ActionKind.UndoMove, pokemonId: "caster" });
    expect(caster).toEqual(before);
  });
});
