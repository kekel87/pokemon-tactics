import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { Direction } from "../../enums/direction";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import {
  CASTER_TILE,
  endActiveTurn,
  endTurnsUntil,
  FOE_TILE,
  playMove,
  setupMove,
  volatile,
} from "../../testing";
import type { Action } from "../../types/action";
import type { BattleEvent } from "../../types/battle-event";
import type { PokemonInstance } from "../../types/pokemon-instance";
import { runReplay } from "../replay-runner";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const isSalted = (pokemon: PokemonInstance): boolean =>
  pokemon.volatileStatuses.some(({ type }) => type === StatusType.Salted);

/** HP the foe loses at the end of its turn, after the blow. */
function gnawed(foe: Partial<PokemonInstance>): number {
  const battle = playMove("salt-cure", { foe });
  const before = battle.foe.currentHp;
  endTurnsUntil(battle, "foe");
  expect(battle.foe.currentHp).toBe(before);
  endActiveTurn(battle.engine);
  return before - battle.foe.currentHp;
}

describe("Salaison (salt-cure)", () => {
  it("salts the target, and tells it", () => {
    const { events, foe } = playMove("salt-cure");
    expect(isSalted(foe)).toBe(true);
    expect(events).toContainEqual({
      type: BattleEventType.StatusApplied,
      targetId: "foe",
      status: StatusType.Salted,
    });
  });

  it("takes 1/16 each turn, 1/8 from Water and Steel, nothing under Garde Magik", () => {
    expect(gnawed({ typeOverride: [PokemonType.Normal] })).toBe(25);
    expect(gnawed({ typeOverride: [PokemonType.Water] })).toBe(50);
    expect(gnawed({ typeOverride: [PokemonType.Steel, PokemonType.Water] })).toBe(50);
    expect(gnawed({ abilityId: "magic-guard" })).toBe(0);
  });

  it("reads the types at the moment of the loss", () => {
    const battle = playMove("salt-cure", { foe: { typeOverride: [PokemonType.Normal] } });
    const before = battle.foe.currentHp;
    battle.foe.typeOverride = [PokemonType.Water];
    endTurnsUntil(battle, "foe");
    endActiveTurn(battle.engine);
    expect(before - battle.foe.currentHp).toBe(50);
  });

  it("goes on turn after turn, down to the K.O.", () => {
    const battle = playMove("salt-cure", {
      caster: volatile(StatusType.Salted),
      foe: { typeOverride: [PokemonType.Water] },
    });
    battle.foe.currentHp = 90;
    endTurnsUntil(battle, "foe");
    expect(battle.caster.currentHp).toBe(375);
    endActiveTurn(battle.engine);
    expect(battle.foe.currentHp).toBe(40);
    if (battle.state.activePokemonId !== "foe") {
      endTurnsUntil(battle, "foe");
    }
    endActiveTurn(battle.engine);
    expect(battle.foe.currentHp).toBe(0);
    expect(isSalted(battle.foe)).toBe(false);
  });

  it("tells of every fall when Prescience strikes on the same turn", () => {
    const battle = playMove("salt-cure", {
      caster: { currentHp: 1, ...volatile(StatusType.Salted) },
      foe: { currentHp: 1000, maxHp: 1000 },
      ally: { position: { x: 5, y: 5 } },
    });
    battle.foe.currentHp = 1;
    battle.state.pendingStrikes = [
      {
        casterId: "caster",
        casterPlayerId: PlayerId.Player1,
        centerPosition: FOE_TILE,
        radius: 0,
        turnsRemaining: 1,
        frozenOffense: {
          level: 50,
          specialAttack: 100,
          power: 120,
          moveType: PokemonType.Normal,
          stabMultiplier: 1,
        },
      },
    ];
    const { events } = battle.engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: Direction.South,
    });
    const told = (type: BattleEventType) =>
      events.flatMap((event) =>
        event.type === type && "pokemonId" in event ? [event.pokemonId] : [],
      );
    expect(told(BattleEventType.PokemonKo)).toEqual(["caster", "foe"]);
    expect(told(BattleEventType.PokemonEliminated)).toEqual(["caster", "foe"]);
    expect(battle.caster.volatileStatuses).toEqual([]);
    expect(events.at(-1)).toMatchObject({
      type: BattleEventType.BattleEnded,
      winnerId: PlayerId.Player1,
    });
  });

  describe("one salt per caster", () => {
    const OTHER_TILE = { x: 2, y: 1 };

    /** `foe` salted by the caster, its turn come again, `other` next to it. */
    function salted(other: Partial<PokemonInstance> = {}) {
      const battle = playMove("salt-cure", {
        caster: { moveIds: ["salt-cure"] },
        foe: { moveIds: ["tackle"] },
        ally: { playerId: PlayerId.Player2, position: OTHER_TILE, ...other },
      });
      expect(isSalted(battle.foe)).toBe(true);
      endTurnsUntil(battle, "caster");
      return battle;
    }

    const salt = (battle: ReturnType<typeof salted>, targetPosition = OTHER_TILE) =>
      battle.engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "salt-cure",
        targetPosition,
      }).events;

    const freed = (events: readonly BattleEvent[]) =>
      events.flatMap((event) =>
        event.type === BattleEventType.StatusRemoved && event.status === StatusType.Salted
          ? [event.targetId]
          : [],
      );

    it("frees the former target when another is salted, and tells it", () => {
      const battle = salted();
      expect(freed(salt(battle))).toEqual(["foe"]);
      expect(isSalted(battle.foe)).toBe(false);
      expect(isSalted(battle.ally())).toBe(true);
    });

    it("keeps the former target salted when the new one isn't", () => {
      for (const other of [
        { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
        { substituteHp: 300 },
        { abilityId: "shield-dust" },
        { heldItemId: HeldItemId.CovertCloak },
        { currentHp: 1 },
      ]) {
        const battle = salted();
        Object.assign(battle.ally(), other);
        expect(freed(salt(battle)), JSON.stringify(other)).toEqual([]);
        expect(isSalted(battle.foe)).toBe(true);
        expect(isSalted(battle.ally())).toBe(false);
      }
      const missed = salted();
      vi.mocked(Math.random).mockReturnValue(0.999);
      missed.caster.statStages.accuracy = -6;
      expect(freed(salt(missed))).toEqual([]);
      expect(isSalted(missed.foe)).toBe(true);
    });

    it("leaves a mon salted by somebody else to its first salt", () => {
      const battle = salted({
        volatileStatuses: [{ type: StatusType.Salted, remainingTurns: -1, sourceId: "ally" }],
      });
      expect(freed(salt(battle))).toEqual([]);
      expect(isSalted(battle.foe)).toBe(true);
      expect(battle.ally().volatileStatuses).toMatchObject([{ sourceId: "ally" }]);
    });

    it("changes nothing when it salts the same one again", () => {
      const battle = salted();
      expect(freed(salt(battle, FOE_TILE))).toEqual([]);
      expect(battle.foe.volatileStatuses).toHaveLength(1);
    });

    it("outlives a move its caster takes back, and replays the same", () => {
      const start = () => setupMove("salt-cure", { ally: { position: { x: 5, y: 5 } } });
      const live = start();
      const get = (battle: ReturnType<typeof start>, id: string) => {
        const mon = battle.state.pokemon.get(id);
        if (!mon) {
          throw new Error(`${id} is not on the board`);
        }
        return mon;
      };
      const play = (action: Action) =>
        expect(live.engine.submitAction(PlayerId.Player1, action).success).toBe(true);

      play({
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "salt-cure",
        targetPosition: FOE_TILE,
      });
      const salt = structuredClone(get(live, "foe").volatileStatuses);
      expect(salt).toMatchObject([{ type: StatusType.Salted, sourceId: "caster" }]);

      endActiveTurn(live.engine);
      endTurnsUntil(live, "caster");
      play({ kind: ActionKind.Move, pokemonId: "caster", path: [{ x: 2, y: 1 }] });
      play({ kind: ActionKind.UndoMove, pokemonId: "caster" });
      expect(get(live, "caster").position).toEqual(CASTER_TILE);
      expect(get(live, "foe").volatileStatuses).toEqual(salt);

      const replayed = start();
      runReplay(live.engine.exportReplay(), () => replayed.engine);
      expect([...replayed.state.pokemon.values()]).toEqual([...live.state.pokemon.values()]);
      expect(get(replayed, "foe").currentHp).toBeLessThan(400);
    });

    it("ends when its caster falls to a foe, and does not come back with it", () => {
      const battle = playMove("salt-cure", {
        foe: { moveIds: ["tackle"] },
        ally: { moveIds: ["revival-blessing"] },
      });
      const play = (playerId: PlayerId, pokemonId: string, moveId: string) =>
        battle.engine.submitAction(playerId, {
          kind: ActionKind.UseMove,
          pokemonId,
          moveId,
          targetPosition: CASTER_TILE,
        });
      battle.caster.currentHp = 1;
      endTurnsUntil(battle, "foe");
      expect(freed(play(PlayerId.Player2, "foe", "tackle").events)).toEqual(["foe"]);
      expect(battle.caster.currentHp).toBe(0);

      const before = battle.foe.currentHp;
      endTurnsUntil(battle, "ally");
      expect(play(PlayerId.Player1, "ally", "revival-blessing").success).toBe(true);
      expect(battle.caster.currentHp).toBeGreaterThan(0);
      expect(isSalted(battle.foe)).toBe(false);
      endTurnsUntil(battle, "foe");
      endActiveTurn(battle.engine);
      expect(battle.foe.currentHp).toBe(before);
    });

    it.each([
      ["Orbe Vie", { heldItemId: HeldItemId.LifeOrb }, {}],
      ["Baie Jaboca", {}, { heldItemId: HeldItemId.JabocaBerry }],
    ])("leaves no salt when its caster falls on the blow itself: %s", (_name, caster, foe) => {
      const battle = playMove("salt-cure", {
        caster: { currentHp: 1, ...caster },
        foe,
        ally: { position: { x: 5, y: 5 } },
      });
      expect(battle.caster.currentHp).toBe(0);
      expect(isSalted(battle.foe)).toBe(false);
    });
  });

  it("is kept off by Abri, a Clone, Écran Poudre and Cape Obscure", () => {
    for (const foe of [
      { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      { substituteHp: 300 },
      { abilityId: "shield-dust" },
      { heldItemId: HeldItemId.CovertCloak },
    ]) {
      expect(isSalted(playMove("salt-cure", { foe }).foe), JSON.stringify(foe)).toBe(false);
    }
  });

  it("is traded for power by Sans Limite", () => {
    expect(isSalted(playMove("salt-cure", { caster: { abilityId: "sheer-force" } }).foe)).toBe(
      false,
    );
  });

  it("is not washed away by Tour Rapide nor handed over by Relais", () => {
    const spun = playMove("rapid-spin", { caster: volatile(StatusType.Salted) });
    expect(isSalted(spun.caster)).toBe(true);

    const passed = playMove("baton-pass", {
      caster: volatile(StatusType.Salted),
      ally: {},
      at: { x: 2, y: 3 },
    });
    expect(isSalted(passed.caster)).toBe(true);
    expect(isSalted(passed.ally())).toBe(false);
  });
});
