import { describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { Direction } from "../../enums/direction";
import { HeldItemId } from "../../enums/held-item-id";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import {
  buildMoveTestEngine,
  endActiveTurn,
  endTurnUntilActor,
  MockPokemon,
  playMove,
  volatile,
} from "../../testing";

function makeCaster() {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["future-sight"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
}

function makeFoe(position: { x: number; y: number }) {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position,
    currentHp: 300,
    maxHp: 300,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
}

function landStrike(
  engine: ReturnType<typeof buildMoveTestEngine>["engine"],
  state: ReturnType<typeof buildMoveTestEngine>["state"],
): boolean {
  for (let turn = 0; turn < 10; turn += 1) {
    const activeId = state.activePokemonId;
    const player = state.pokemon.get(activeId)?.playerId ?? PlayerId.Player1;
    const result = engine.submitAction(player, {
      kind: ActionKind.EndTurn,
      pokemonId: activeId,
      direction: Direction.South,
    });
    if (result.events.some((event) => event.type === BattleEventType.FutureSightStruck)) {
      return true;
    }
  }
  return false;
}

describe("future-sight", () => {
  it("locks a tile and does not strike on the cast turn", () => {
    const { engine, state } = buildMoveTestEngine([makeCaster(), makeFoe({ x: 2, y: 0 })]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "future-sight",
      targetPosition: { x: 2, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.FutureSightPosted);
    expect(state.pendingStrikes).toHaveLength(1);
    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
  });

  it("strikes the occupant of the locked tile after the delay", () => {
    const { engine, state } = buildMoveTestEngine([makeCaster(), makeFoe({ x: 2, y: 0 })]);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "future-sight",
      targetPosition: { x: 2, y: 0 },
    });

    const landed = landStrike(engine, state);

    expect(landed).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
    expect(state.pendingStrikes).toHaveLength(0);
  });

  it("strikes twice as hard on a foe left open by Charge Glaive", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const taken = (isOpen: boolean) => {
      const battle = playMove("future-sight");
      while (battle.state.pendingStrikes.length > 0) {
        // It closes up on its own turn, before the caster's.
        Object.assign(battle.foe, isOpen ? volatile(StatusType.Exposed) : {});
        endActiveTurn(battle.engine);
      }
      return battle.foe.maxHp - battle.foe.currentHp;
    };
    const plain = taken(false);
    expect(plain).toBeGreaterThan(0);
    expect(Math.abs(taken(true) - plain * 2)).toBeLessThanOrEqual(1);
    vi.restoreAllMocks();
  });

  it("fizzles when the locked tile is empty at landing (no occupant)", () => {
    const { engine, state } = buildMoveTestEngine([makeCaster(), makeFoe({ x: 5, y: 5 })]);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "future-sight",
      targetPosition: { x: 2, y: 0 },
    });

    const landed = landStrike(engine, state);

    expect(landed).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
    expect(state.pendingStrikes).toHaveLength(0);
  });

  it("fails when a strike is already locked on the tile", () => {
    const { engine, state } = buildMoveTestEngine([makeCaster(), makeFoe({ x: 2, y: 0 })]);
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "future-sight",
      targetPosition: { x: 2, y: 0 },
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "caster",
      direction: Direction.South,
    });
    endTurnUntilActor(engine, state, "caster");

    const second = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "future-sight",
      targetPosition: { x: 2, y: 0 },
    });

    expect(second.events.map((event) => event.type)).toContain(BattleEventType.FutureSightFailed);
    expect(state.pendingStrikes).toHaveLength(1);
  });

  it("foretells what its strike will take, whatever its user holds and wherever it stands", () => {
    const lost = [0, 0.999].map((roll) => {
      const caster = { ...makeCaster(), heldItemId: HeldItemId.LifeOrb };
      const foe = { ...makeFoe({ x: 2, y: 0 }), orientation: Direction.East, substituteHp: 40 };
      const { engine, state } = buildMoveTestEngine([caster, foe], { random: () => roll });
      const aim = { x: 2, y: 0 };
      const foreseen = engine.previewMove("caster", "future-sight", "foe", aim);
      expect(foreseen).toMatchObject({ critChance: 0, damage: { facingModifier: 1 } });

      engine.submitAction(PlayerId.Player1, {
        kind: ActionKind.UseMove,
        pokemonId: "caster",
        moveId: "future-sight",
        targetPosition: aim,
      });
      expect(landStrike(engine, state)).toBe(true);

      return { foreseen: foreseen?.damage, real: 300 - (state.pokemon.get("foe")?.currentHp ?? 0) };
    });

    const [low, high] = lost;
    expect(low?.foreseen?.min).toBe(low?.real);
    // The highest roll is never quite reached.
    expect((high?.foreseen?.max ?? 0) - (high?.real ?? 0)).toBeOneOf([0, 1]);
  });
});
