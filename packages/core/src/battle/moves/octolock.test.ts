import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatName } from "../../enums/stat-name";
import { StatusType } from "../../enums/status-type";
import { endTurnsUntil, playMove } from "../../testing";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isHeld = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Trapped);

const defensesOf = ({ statStages }: PokemonInstance) => [
  statStages[StatName.Defense],
  statStages[StatName.SpDefense],
];

describe("Octoprise (octolock)", () => {
  it("holds the foe, then wears its defenses down at the end of each of its turns", () => {
    const battle = playMove("octolock");
    const seen: BattleEvent[] = [];
    battle.engine.on(BattleEventType.StatChanged, (event) => seen.push(event));
    expect(isHeld(battle.foe)).toBe(true);
    expect(defensesOf(battle.foe)).toEqual([0, 0]);

    endTurnsUntil(battle, "foe");
    endTurnsUntil(battle, "foe");
    expect(defensesOf(battle.foe)).toEqual([-1, -1]);
    expect(seen).toHaveLength(2);

    endTurnsUntil(battle, "foe");
    expect(defensesOf(battle.foe)).toEqual([-2, -2]);
    expect(defensesOf(battle.caster)).toEqual([0, 0]);
  });

  it("stops as soon as its user walks away", () => {
    const battle = playMove("octolock");
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    endTurnsUntil(battle, "foe");
    endTurnsUntil(battle, "caster");

    expect(isHeld(battle.foe)).toBe(false);
    expect(defensesOf(battle.foe)).toEqual([0, 0]);
  });

  it("holds again when its user takes that step back", () => {
    const battle = playMove("octolock");
    battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "caster",
      path: [{ x: 1, y: 2 }],
    });
    const { success } = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UndoMove,
      pokemonId: "caster",
    });

    expect(success).toBe(true);
    const foe = battle.state.pokemon.get("foe");
    expect(foe && isHeld(foe)).toBe(true);
  });

  it("spares the stats of Corps Sain, and wakes Acharné", () => {
    const [clearBody, defiant] = ["clear-body", "defiant"].map((abilityId) => {
      const battle = playMove("octolock", { foe: { abilityId } });
      endTurnsUntil(battle, "foe");
      endTurnsUntil(battle, "foe");
      return battle.foe;
    });

    expect(clearBody && isHeld(clearBody)).toBe(true);
    expect(clearBody && defensesOf(clearBody)).toEqual([0, 0]);
    expect(defiant?.statStages[StatName.Attack]).toBe(4);
  });

  it("does not take hold of a Ghost nor of a Clone", () => {
    for (const foe of [{ typeOverride: [PokemonType.Ghost] }, { substituteHp: 100 }]) {
      expect(isHeld(playMove("octolock", { foe }).foe)).toBe(false);
    }
  });
});
