import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { ALLY_TILE, CASTER_TILE, setupMove } from "../testing";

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
});
