import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { Direction } from "../../enums/direction";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { StatusType } from "../../enums/status-type";
import { endActiveTurn, endTurnsUntil, FOE_TILE, playMove, volatile } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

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
