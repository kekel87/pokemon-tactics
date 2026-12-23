import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { FieldTerrain } from "../enums/field-terrain";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { playMove, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { postFieldTerrain } from "./field-terrain-system";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const badlyPoisoned = {
  statusEffects: [{ type: StatusType.BadlyPoisoned, remainingTurns: null }],
  toxicCounter: 5,
};

/** Walk the caster along `path`, look at the board, take the step back, and compare with before. */
function walkAndBack(battle: ReturnType<typeof setupMove>, path: Position[], look: () => void) {
  const { engine, state } = battle;
  const board = () => structuredClone([...state.pokemon.values()]);
  const before = { board: board(), timeline: engine.predictCtTimeline(12) };
  const step = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.Move,
    pokemonId: "caster",
    path,
  });
  expect(step.success).toBe(true);
  look();
  const undo = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UndoMove,
    pokemonId: "caster",
  });
  expect(undo.success).toBe(true);
  expect({ board: board(), timeline: engine.predictCtTimeline(12) }).toEqual(before);
}

describe("a cancelled move leaves no trace", () => {
  it("gives back the poison Voile Pastel had cured on the way", () => {
    const battle = setupMove("splash", {
      caster: { position: { x: 0, y: 0 }, abilityId: "pastel-veil" },
      ally: { position: { x: 3, y: 0 }, ...badlyPoisoned },
      foe: { position: { x: 5, y: 5 } },
    });
    walkAndBack(battle, [{ x: 1, y: 0 }], () => {
      expect(battle.state.pokemon.get("ally")?.statusEffects).toEqual([]);
    });
  });

  it("gives back a poison that was only waiting for the next step to be cured", () => {
    const battle = setupMove("splash", { foe: { abilityId: "pastel-veil" } });
    Object.assign(battle.state.pokemon.get("foe") ?? {}, structuredClone(badlyPoisoned));
    walkAndBack(battle, [{ x: 2, y: 1 }], () => {
      expect(battle.state.pokemon.get("foe")?.statusEffects).toEqual([]);
    });
  });

  it("gives back the pace Surf Caudal had won or lost", () => {
    for (const [anchor, step] of [
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      [
        { x: 5, y: 5 },
        { x: 4, y: 4 },
      ],
    ] as const) {
      const battle = setupMove("splash", { caster: { abilityId: "surge-surfer" } });
      const caster = battle.state.pokemon.get("caster") as PokemonInstance;
      postFieldTerrain(battle.state, { ...caster, position: anchor }, FieldTerrain.Electric);
      const path =
        step.x === 1
          ? [
              { x: 2, y: 1 },
              { x: 1, y: 1 },
            ]
          : [{ x: 2, y: 3 }];
      walkAndBack(battle, path, () => undefined);
    }
  });

  it("gives back the lock Gaz Inhibiteur had lifted", () => {
    const battle = setupMove("splash", {
      caster: { abilityId: "neutralizing-gas" },
      foe: {
        position: { x: 5, y: 2 },
        abilityId: "gorilla-tactics",
        lockedMoveId: "tackle",
      },
    });
    walkAndBack(battle, [{ x: 3, y: 2 }], () => {
      expect(battle.state.pokemon.get("foe")?.lockedMoveId).toBeUndefined();
    });
  });
});

describe("Gaz Inhibiteur lifts as soon as its holder is gone", () => {
  it("wakes the talents around on the very blow, for a later step to undo cleanly", () => {
    const battle = playMove("tackle", {
      caster: { abilityId: "huge-power" },
      foe: { abilityId: "neutralizing-gas", currentHp: 1 },
      ally: { playerId: PlayerId.Player2, position: { x: 5, y: 5 } },
    });
    expect(battle.caster.abilitySuppressedByGas).toBeUndefined();
    walkAndBack(battle, [{ x: 2, y: 1 }], () => undefined);
  });

  it("goes with the talent too", () => {
    const battle = playMove("gastro-acid", {
      caster: { abilityId: "huge-power" },
      foe: { abilityId: "neutralizing-gas" },
    });
    expect(battle.caster.abilitySuppressedByGas).toBeUndefined();
  });
});
