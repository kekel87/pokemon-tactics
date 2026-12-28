import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { Weather } from "../enums/weather";
import { buildItemTestEngine, buildMoveTestEngine, MockPokemon } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";

function setup(playerOverrides: Partial<PokemonInstance>, foeOverrides: Partial<PokemonInstance>) {
  const player = MockPokemon.fresh(MockPokemon.base, {
    id: "player",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    orientation: Direction.East,
    derivedStats: { movement: 4, jump: 1, initiative: 100 },
    ...playerOverrides,
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 3, y: 2 },
    currentHp: 300,
    maxHp: 300,
    derivedStats: { movement: 4, jump: 1, initiative: 10 },
    ...foeOverrides,
  });
  return buildMoveTestEngine([player, foe]);
}

function abilityActivated(events: { type: string }[], abilityId: string): boolean {
  return events.some(
    (event) =>
      event.type === BattleEventType.AbilityActivated &&
      "abilityId" in event &&
      event.abilityId === abilityId,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Sable Volant (sand-stream)", () => {
  it("summons a 5-turn sandstorm at battle start", () => {
    const { state } = setup({ abilityId: "sand-stream" }, { position: { x: 5, y: 5 } });

    expect(state.weather).toBe(Weather.Sandstorm);
    expect(state.weatherTurnsRemaining).toBe(5);
  });
});

describe("Armumagma (magma-armor)", () => {
  it("blocks the freeze of Laser Glace", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["ice-beam"] }, { abilityId: "magma-armor" });

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "ice-beam",
      targetPosition: { x: 3, y: 2 },
    });

    expect(result.success).toBe(true);
    expect(state.pokemon.get("foe")?.statusEffects.some((s) => s.type === StatusType.Frozen)).toBe(
      false,
    );
    expect(abilityActivated(result.events, "magma-armor")).toBe(true);
  });

  it("lets the same freeze land on a mon without the ability", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["ice-beam"] }, { abilityId: "guts" });

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "ice-beam",
      targetPosition: { x: 3, y: 2 },
    });

    expect(state.pokemon.get("foe")?.statusEffects.some((s) => s.type === StatusType.Frozen)).toBe(
      true,
    );
  });
});

describe("Turbo (speed-boost)", () => {
  it("raises Speed by one stage at the end of the holder's turn", () => {
    const { engine, state } = setup({ abilityId: "speed-boost" }, { position: { x: 5, y: 5 } });

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "player",
      direction: Direction.East,
    });

    expect(state.pokemon.get("player")?.statStages[StatName.Speed]).toBe(1);
    expect(abilityActivated(result.events, "speed-boost")).toBe(true);
  });

  it("widens the movement range with the Speed stage", () => {
    const { engine, state } = setup({ abilityId: "speed-boost" }, { position: { x: 5, y: 5 } });
    const holder = state.pokemon.get("player");
    if (!holder) {
      throw new Error("missing holder");
    }
    // A stale range: only a recomputation from the new Speed stage can move it.
    holder.derivedStats.movement = 0;

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "player",
      direction: Direction.East,
    });

    expect(holder.derivedStats.movement).toBeGreaterThan(0);
  });

  it("stays silent at +6", () => {
    const { engine, state } = setup({ abilityId: "speed-boost" }, { position: { x: 5, y: 5 } });
    const player = state.pokemon.get("player");
    if (player !== undefined) {
      player.statStages[StatName.Speed] = 6;
    }

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "player",
      direction: Direction.East,
    });

    expect(state.pokemon.get("player")?.statStages[StatName.Speed]).toBe(6);
    expect(abilityActivated(result.events, "speed-boost")).toBe(false);
  });
});

describe("Marque Ombre (shadow-tag)", () => {
  function canMove(engine: ReturnType<typeof setup>["engine"]): boolean {
    return engine
      .getLegalActions(PlayerId.Player1)
      .some((action) => action.kind === ActionKind.Move);
  }

  it("blocks an adjacent enemy from moving", () => {
    const { engine } = setup({ abilityId: "guts" }, { abilityId: "shadow-tag" });

    expect(canMove(engine)).toBe(false);
  });

  it("also traps a Flying-type enemy, unlike Arena Trap", () => {
    const { engine } = setup(
      { abilityId: "guts", typeOverride: [PokemonType.Flying] },
      { abilityId: "shadow-tag" },
    );

    expect(canMove(engine)).toBe(false);
  });

  it("does not trap a Ghost-type enemy", () => {
    const { engine } = setup(
      { abilityId: "guts", typeOverride: [PokemonType.Ghost] },
      { abilityId: "shadow-tag" },
    );

    expect(canMove(engine)).toBe(true);
  });

  it("does not trap another Shadow Tag holder", () => {
    const { engine } = setup({ abilityId: "shadow-tag" }, { abilityId: "shadow-tag" });

    expect(canMove(engine)).toBe(true);
  });

  it("does not trap when the holder is two tiles away", () => {
    const { engine } = setup(
      { abilityId: "guts" },
      { abilityId: "shadow-tag", position: { x: 4, y: 2 } },
    );

    expect(canMove(engine)).toBe(true);
  });
});

describe("Ventouse (suction-cups)", () => {
  it("resists the knockback of Draco-Queue", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup({ moveIds: ["dragon-tail"] }, { abilityId: "suction-cups" });

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "dragon-tail",
      targetPosition: { x: 3, y: 2 },
    });

    expect(result.events.map((event) => event.type)).toContain(BattleEventType.DamageDealt);
    expect(result.events.map((event) => event.type)).not.toContain(
      BattleEventType.KnockbackApplied,
    );
    expect(state.pokemon.get("foe")?.position).toEqual({ x: 3, y: 2 });
    expect(abilityActivated(result.events, "suction-cups")).toBe(true);
  });

  it("is ignored by a Brise Moule attacker", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup(
      { moveIds: ["dragon-tail"], abilityId: "mold-breaker" },
      { abilityId: "suction-cups" },
    );

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "dragon-tail",
      targetPosition: { x: 3, y: 2 },
    });

    expect(state.pokemon.get("foe")?.position).toEqual({ x: 4, y: 2 });
  });

  it("resists being phazed back to spawn by Cyclone", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { engine, state } = setup(
      { moveIds: ["whirlwind"] },
      { abilityId: "suction-cups", spawnPosition: { x: 5, y: 5 } },
    );

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "whirlwind",
      targetPosition: { x: 2, y: 2 },
    });

    expect(result.events.map((event) => event.type)).not.toContain(BattleEventType.Teleported);
    expect(state.pokemon.get("foe")?.position).toEqual({ x: 3, y: 2 });
    expect(abilityActivated(result.events, "suction-cups")).toBe(true);
  });

  it("resists the Carton Rouge eject, and the card is used up all the same", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const attacker = MockPokemon.fresh(MockPokemon.squirtle, {
      id: "attacker",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 2 },
      orientation: Direction.West,
      moveIds: ["tackle"],
      abilityId: "suction-cups",
      spawnPosition: { x: 5, y: 5 },
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const holder = MockPokemon.fresh(MockPokemon.charmander, {
      id: "holder",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 2 },
      currentHp: 300,
      maxHp: 300,
      heldItemId: HeldItemId.RedCard,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildItemTestEngine([attacker, holder]);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "attacker",
      moveId: "tackle",
      targetPosition: { x: 2, y: 2 },
    });

    expect(state.pokemon.get("attacker")?.position).toEqual({ x: 3, y: 2 });
    expect(state.pokemon.get("holder")?.heldItemId).toBeUndefined();
    expect(state.pokemon.get("holder")?.consumedItemId).toBe(HeldItemId.RedCard);
  });

  it("makes the AI predict no knockback on the holder", () => {
    const { engine, state } = setup({}, { abilityId: "suction-cups" });
    const foe = state.pokemon.get("foe");

    expect(foe && engine.predictKnockback("player", foe, 1)).toBeNull();
  });
});
