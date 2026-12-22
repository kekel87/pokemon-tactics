import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { endActiveTurn, eventTypes, playMove, setupMove } from "../testing";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { postAura } from "./aura-system";
import { postFieldTerrain } from "./field-terrain-system";

afterEach(() => {
  vi.restoreAllMocks();
});

const uproaring = { lockInMoveId: "uproar", lockInTurnsRemaining: 2 };

function monOf(state: BattleState, id: string): PokemonInstance {
  const pokemon = state.pokemon.get(id);
  if (!pokemon) {
    throw new Error(`${id} is not on the board`);
  }
  return pokemon;
}

describe("who Bâillement can make drowsy", () => {
  it("fails on a target that already has a major status", () => {
    const { foe, events } = playMove("yawn", {
      foe: { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] },
    });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(foe.drowsyTurns).toBeUndefined();
  });

  it("fails on a target that is already drowsy", () => {
    const { events } = playMove("yawn", { foe: { drowsyTurns: 1 } });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
  });

  it.each(["insomnia", "vital-spirit"])("fails on a target with %s", (abilityId) => {
    const { foe, events } = playMove("yawn", { foe: { abilityId } });

    expect(eventTypes(events)).toContain(BattleEventType.MoveFailed);
    expect(foe.drowsyTurns).toBeUndefined();
  });

  it("is stopped by a Clone and by Rune Protect", () => {
    expect(playMove("yawn", { foe: { substituteHp: 100 } }).foe.drowsyTurns).toBeUndefined();

    const { engine, state } = setupMove("yawn");
    const foe = monOf(state, "foe");
    postAura(state, foe, AuraKind.Safeguard);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "yawn",
      targetPosition: foe.position,
    });
    expect(foe.drowsyTurns).toBeUndefined();
  });

  it("fails within reach of a Brouhaha", () => {
    const { foe } = playMove("yawn", { ally: uproaring });

    expect(foe.drowsyTurns).toBeUndefined();
  });

  it("works far from a Brouhaha, or once its user has fainted", () => {
    const far = playMove("yawn", { ally: { ...uproaring, position: { x: 0, y: 5 } } });
    const fainted = playMove("yawn", { ally: { ...uproaring, currentHp: 0 } });

    expect(far.foe.drowsyTurns).toBe(1);
    expect(fainted.foe.drowsyTurns).toBe(1);
  });
});

describe("falling asleep at the end of the drowsy turn", () => {
  function drowsyFoe(foe: Partial<PokemonInstance> = {}) {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const battle = playMove("yawn", { foe });
    endActiveTurn(battle.engine);
    return battle;
  }

  const isAsleep = (pokemon: PokemonInstance) =>
    pokemon.statusEffects.some((status) => status.type === StatusType.Asleep);

  it("puts the target to sleep once it has played", () => {
    const { engine, foe } = drowsyFoe();
    expect(isAsleep(foe)).toBe(false);

    endActiveTurn(engine);

    expect(isAsleep(foe)).toBe(true);
  });

  it.each([FieldTerrain.Electric, FieldTerrain.Misty])(
    "keeps a grounded target awake on %s terrain",
    (kind) => {
      const { engine, state, foe } = drowsyFoe();
      postFieldTerrain(state, monOf(state, "caster"), kind);

      endActiveTurn(engine);

      expect(isAsleep(foe)).toBe(false);
    },
  );

  it("lets a flying target fall asleep over Electric Terrain", () => {
    const { engine, state, foe } = drowsyFoe({ definitionId: "pidgey" });
    postFieldTerrain(state, monOf(state, "caster"), FieldTerrain.Electric);

    endActiveTurn(engine);

    expect(isAsleep(foe)).toBe(true);
  });

  it("keeps the target awake if it got another status meanwhile", () => {
    const { engine, foe } = drowsyFoe();
    foe.statusEffects.push({ type: StatusType.Burned, remainingTurns: null });

    endActiveTurn(engine);

    expect(isAsleep(foe)).toBe(false);
  });

  it("sleeps for less time with Matinal", () => {
    const normal = drowsyFoe();
    endActiveTurn(normal.engine);
    const early = drowsyFoe({ abilityId: "early-bird" });
    endActiveTurn(early.engine);
    const turns = (pokemon: PokemonInstance) =>
      pokemon.statusEffects.find((status) => status.type === StatusType.Asleep)?.remainingTurns ??
      0;

    expect(turns(early.foe)).toBeGreaterThan(0);
    expect(turns(early.foe)).toBeLessThan(turns(normal.foe));
  });
});

describe("Feuille Garde and the weather", () => {
  function yawnInSun(ally?: Partial<PokemonInstance>, abilityId = "leaf-guard") {
    const battle = setupMove("yawn", { foe: { abilityId }, ally });
    battle.state.weather = Weather.Sun;
    battle.state.weatherTurnsRemaining = 5;
    const result = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "yawn",
      targetPosition: monOf(battle.state, "foe").position,
    });
    expect(result.success).toBe(true);
    return monOf(battle.state, "foe");
  }

  it("keeps its holder awake in the sun only", () => {
    expect(yawnInSun().drowsyTurns).toBeUndefined();
    expect(playMove("yawn", { foe: { abilityId: "leaf-guard" } }).foe.drowsyTurns).toBe(1);
  });

  it("does nothing while Ciel Gris cancels the sun, unless its user has fainted", () => {
    expect(yawnInSun({ abilityId: "cloud-nine" }).drowsyTurns).toBe(1);
    expect(yawnInSun({ abilityId: "cloud-nine", currentHp: 0 }).drowsyTurns).toBeUndefined();
  });
});
