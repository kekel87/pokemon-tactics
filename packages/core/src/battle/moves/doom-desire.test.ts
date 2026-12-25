import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { Direction } from "../../enums/direction";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function setup(foePosition: { x: number; y: number }) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["doom-desire"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: foePosition,
    currentHp: 300,
    maxHp: 300,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  return buildMoveTestEngine([caster, foe], { random: () => 0.5 });
}

function cast(
  engine: ReturnType<typeof setup>["engine"],
  targetPosition: { x: number; y: number },
) {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "doom-desire",
    targetPosition,
  });
}

function strikeAfterDelay(
  engine: ReturnType<typeof setup>["engine"],
  state: ReturnType<typeof setup>["state"],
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

describe("doom-desire", () => {
  it("locks a tile at range 4 and deals no damage on the cast turn", () => {
    const { engine, state } = setup({ x: 4, y: 0 });
    const result = cast(engine, { x: 4, y: 0 });
    expect(result.success).toBe(true);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.FutureSightPosted);
    expect(state.pendingStrikes).toHaveLength(1);
    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
  });

  it("strikes the occupant of the locked tile after the delay", () => {
    const { engine, state } = setup({ x: 2, y: 0 });
    cast(engine, { x: 2, y: 0 });
    expect(strikeAfterDelay(engine, state)).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
  });

  it("also strikes a foe standing next to the locked tile (radius 1)", () => {
    const { engine, state } = setup({ x: 2, y: 1 });
    cast(engine, { x: 2, y: 0 });
    expect(strikeAfterDelay(engine, state)).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBeLessThan(300);
  });

  it("promises no damage on a tile that already awaits a strike", () => {
    const { engine } = setup({ x: 2, y: 0 });
    const foreseen = (aim: { x: number; y: number }) =>
      engine.previewMove("caster", "doom-desire", "foe", aim)?.damage?.max;
    expect(foreseen({ x: 2, y: 0 })).toBeGreaterThan(0);
    cast(engine, { x: 2, y: 0 });
    expect(foreseen({ x: 2, y: 0 })).toBe(0);
    expect(foreseen({ x: 2, y: 1 })).toBeGreaterThan(0);
  });

  it("does not strike a foe outside the radius", () => {
    const { engine, state } = setup({ x: 5, y: 5 });
    cast(engine, { x: 2, y: 0 });
    strikeAfterDelay(engine, state);
    expect(state.pokemon.get("foe")?.currentHp).toBe(300);
  });

  it("cannot target a tile beyond range 4", () => {
    const { engine } = setup({ x: 5, y: 0 });
    const result = cast(engine, { x: 5, y: 0 });
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
