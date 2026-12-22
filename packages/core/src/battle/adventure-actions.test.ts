import { describe, expect, it } from "vitest";
import { AdventureItemId } from "../adventure/battle/adventure-item";
import { ActionKind } from "../enums/action-kind";
import { BallOutcome } from "../enums/ball-outcome";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { PlayerId } from "../enums/player-id";
import { StatusType } from "../enums/status-type";
import { MockBattle } from "../testing/mock-battle";
import { MockPokemon } from "../testing/mock-pokemon";
import type { BattleState } from "../types/battle-state";
import { directionFromTo } from "../utils/direction";
import { ballCaptureChance, countsForSide } from "./adventure-actions";
import { BattleEngine } from "./BattleEngine";

function buildAdventure(
  wildHp: number,
  allyHp = 100,
): { engine: BattleEngine; state: BattleState } {
  const trainer = MockPokemon.fresh(MockBattle.player1Fast, {
    id: "trainer",
    isTrainer: true,
    moveIds: [],
    position: { x: 0, y: 0 },
    baseStats: { hp: 100, attack: 50, defense: 50, spAttack: 50, spDefense: 50, speed: 200 },
  });
  const ally = MockPokemon.fresh(MockBattle.player1Fast, {
    id: "ally",
    currentHp: allyHp,
    position: { x: 1, y: 0 },
  });
  const wild = MockPokemon.fresh(MockBattle.player2Slow, {
    id: "wild",
    currentHp: wildHp,
    catchRate: 255,
    position: { x: 3, y: 0 },
  });
  const state = MockBattle.stateFrom([trainer, ally, wild]);
  state.adventure = {
    bags: { [PlayerId.Player1]: { [AdventureItemId.PokeBall]: 2, [AdventureItemId.Potion]: 1 } },
    wildPlayerIds: [PlayerId.Player2],
    trainerKoCountdown: {},
    capturedIds: [],
    healedIds: [],
  };
  const engine = new BattleEngine(state, new Map(), undefined, undefined, undefined, () => 0);
  engine.pinActiveForTest("trainer");
  return { engine, state };
}

describe("trainer on the grid (plan 255)", () => {
  it("offers balls on wild mons in range and items on hurt allies, no attacks", () => {
    const { engine } = buildAdventure(50, 40);
    const kinds = engine.getLegalActions(PlayerId.Player1).map((action) => action.kind);
    expect(kinds).toContain(ActionKind.ThrowBall);
    expect(kinds).toContain(ActionKind.UseItem);
    expect(kinds).not.toContain(ActionKind.UseMove);
  });

  it("offers no action for an evolution item, which only serves outside battle", () => {
    const { engine, state } = buildAdventure(50, 40);
    if (state.adventure !== undefined) {
      state.adventure.bags[PlayerId.Player1] = { [AdventureItemId.ThunderStone]: 1 };
    }
    const kinds = engine.getLegalActions(PlayerId.Player1).map((action) => action.kind);
    expect(kinds).not.toContain(ActionKind.UseItem);
    expect(kinds).not.toContain(ActionKind.ThrowBall);
  });

  function ballTargets(engine: BattleEngine): string[] {
    return engine
      .getLegalActions(PlayerId.Player1)
      .flatMap((action) =>
        action.kind === ActionKind.ThrowBall
          ? [`${action.targetPosition.x},${action.targetPosition.y}`]
          : [],
      );
  }

  function throwAt(engine: BattleEngine, x: number, y: number) {
    return engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.ThrowBall,
      pokemonId: "trainer",
      itemId: AdventureItemId.PokeBall,
      targetPosition: { x, y },
    });
  }

  it("aims a ball at any tile three tiles away at most, never at an ally", () => {
    const { engine } = buildAdventure(50);
    const targets = ballTargets(engine);
    expect(targets).toContain("3,0");
    expect(targets).toContain("0,3");
    expect(targets).not.toContain("4,0");
    expect(targets).not.toContain("1,0");
    expect(targets).not.toContain("0,0");
  });

  it("wastes the ball on an empty tile", () => {
    const { engine, state } = buildAdventure(50);
    const result = throwAt(engine, 0, 2);
    expect(result.success).toBe(true);
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.BallThrown, outcome: BallOutcome.Missed }),
    );
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.PokeBall]).toBe(1);
    expect(state.adventure?.capturedIds).toEqual([]);
  });

  it("sees the ball blocked, and lost, on a trainer's Pokémon", () => {
    const { engine, state } = buildAdventure(50);
    if (state.adventure !== undefined) {
      state.adventure.wildPlayerIds = [];
    }
    const result = throwAt(engine, 3, 0);
    expect(result.events).toContainEqual(
      expect.objectContaining({
        type: BattleEventType.BallThrown,
        outcome: BallOutcome.Blocked,
        targetId: "wild",
      }),
    );
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.PokeBall]).toBe(1);
    expect(state.adventure?.capturedIds).toEqual([]);
  });

  it("refuses a ball thrown at an ally and keeps it", () => {
    const { engine, state } = buildAdventure(50);
    expect(throwAt(engine, 1, 0).success).toBe(false);
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.PokeBall]).toBe(2);
  });

  it("captures the last wild mon and wins the battle", () => {
    const { engine, state } = buildAdventure(1);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.ThrowBall,
      pokemonId: "trainer",
      itemId: AdventureItemId.PokeBall,
      targetPosition: { x: 3, y: 0 },
    });
    expect(result.success).toBe(true);
    expect(result.events).toContainEqual(
      expect.objectContaining({
        type: BattleEventType.BallThrown,
        outcome: BallOutcome.Captured,
        targetId: "wild",
      }),
    );
    expect(state.adventure?.capturedIds).toEqual(["wild"]);
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.PokeBall]).toBe(1);
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.BattleEnded, winnerId: PlayerId.Player1 }),
    );
  });

  it("heals an ally with a potion and spends it", () => {
    const { engine, state } = buildAdventure(50, 40);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseItem,
      pokemonId: "trainer",
      itemId: AdventureItemId.Potion,
      targetPosition: { x: 1, y: 0 },
    });
    expect(result.success).toBe(true);
    expect(state.pokemon.get("ally")?.currentHp).toBe(60);
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.Potion]).toBe(0);
  });

  it("turns toward the Pokémon it heals", () => {
    const { engine, state } = buildAdventure(50, 40);
    const trainer = state.pokemon.get("trainer");
    if (trainer === undefined) {
      throw new Error("trainer missing");
    }
    trainer.orientation = Direction.West;
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseItem,
      pokemonId: "trainer",
      itemId: AdventureItemId.Potion,
      targetPosition: { x: 1, y: 0 },
    });
    expect(trainer.orientation).toBe(directionFromTo(trainer.position, { x: 1, y: 0 }));
  });

  it("turns toward the wild Pokémon it throws a ball at", () => {
    const { engine, state } = buildAdventure(50);
    const trainer = state.pokemon.get("trainer");
    if (trainer === undefined) {
      throw new Error("trainer missing");
    }
    trainer.orientation = Direction.West;
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.ThrowBall,
      pokemonId: "trainer",
      itemId: AdventureItemId.PokeBall,
      targetPosition: { x: 3, y: 0 },
    });
    expect(trainer.orientation).toBe(directionFromTo(trainer.position, { x: 3, y: 0 }));
  });

  it("does not keep a camp alive with only its trainer standing", () => {
    const { engine, state } = buildAdventure(50);
    const ally = state.pokemon.get("ally");
    if (ally === undefined) {
      throw new Error("ally missing");
    }
    const result = engine.forfeit(PlayerId.Player2);
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.BattleEnded, winnerId: PlayerId.Player1 }),
    );
  });

  it("cannot undo its move once it used an item", () => {
    const { engine } = buildAdventure(50, 40);
    const move = engine
      .getLegalActions(PlayerId.Player1)
      .find((action) => action.kind === ActionKind.Move);
    expect(move).toBeDefined();
    if (move !== undefined) {
      engine.submitAction(PlayerId.Player1, move);
    }
    const item = engine
      .getLegalActions(PlayerId.Player1)
      .find((action) => action.kind === ActionKind.UseItem);
    expect(item).toBeDefined();
    if (item !== undefined) {
      engine.submitAction(PlayerId.Player1, item);
    }
    const kinds = engine.getLegalActions(PlayerId.Player1).map((action) => action.kind);
    expect(kinds).not.toContain(ActionKind.UndoMove);
  });

  it("cannot reach into its bag while asleep", () => {
    const { engine, state } = buildAdventure(50, 40);
    state.pokemon
      .get("trainer")
      ?.statusEffects.push({ type: StatusType.Asleep, remainingTurns: 2 });
    const kinds = engine.getLegalActions(PlayerId.Player1).map((action) => action.kind);
    expect(kinds).not.toContain(ActionKind.ThrowBall);
    expect(kinds).not.toContain(ActionKind.UseItem);
  });
});

describe("trainer items, aimed at a tile (plan 259)", () => {
  function itemTargets(engine: BattleEngine): string[] {
    return engine
      .getLegalActions(PlayerId.Player1)
      .flatMap((action) =>
        action.kind === ActionKind.UseItem
          ? [`${action.targetPosition.x},${action.targetPosition.y}`]
          : [],
      );
  }

  function useAt(engine: BattleEngine, itemId: AdventureItemId, x: number, y: number) {
    return engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseItem,
      pokemonId: "trainer",
      itemId,
      targetPosition: { x, y },
    });
  }

  it("aims an item at a neighbouring tile only, never its own", () => {
    const { engine } = buildAdventure(50, 100);
    const targets = itemTargets(engine);
    expect(targets).toContain("1,0");
    expect(targets).toContain("0,1");
    expect(targets).not.toContain("0,2");
    expect(targets).not.toContain("0,0");
  });

  it("wastes a potion on an empty tile", () => {
    const { engine, state } = buildAdventure(50, 40);
    const result = useAt(engine, AdventureItemId.Potion, 0, 1);
    expect(result.success).toBe(true);
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.AdventureItemUsed, hpRestored: 0 }),
    );
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.Potion]).toBe(0);
    expect(state.pokemon.get("ally")?.currentHp).toBe(40);
  });

  it("wastes a potion on an ally at full HP", () => {
    const { engine, state } = buildAdventure(50, 100);
    const result = useAt(engine, AdventureItemId.Potion, 1, 0);
    expect(result.events).toContainEqual(
      expect.objectContaining({ targetId: "ally", hpRestored: 0 }),
    );
    expect(state.adventure?.bags[PlayerId.Player1]?.[AdventureItemId.Potion]).toBe(0);
  });

  it("cures a poisoned ally with an Antidote", () => {
    const { engine, state } = buildAdventure(50, 100);
    if (state.adventure !== undefined) {
      state.adventure.bags[PlayerId.Player1] = { [AdventureItemId.Antidote]: 1 };
    }
    const ally = state.pokemon.get("ally");
    ally?.statusEffects.push({ type: StatusType.Poisoned, remainingTurns: null });
    useAt(engine, AdventureItemId.Antidote, 1, 0);
    expect(ally?.statusEffects).toEqual([]);
  });

  it("cures paralysis and confusion together with a Full Heal, never with a Burn Heal", () => {
    const { engine, state } = buildAdventure(50, 100);
    if (state.adventure !== undefined) {
      state.adventure.bags[PlayerId.Player1] = {
        [AdventureItemId.BurnHeal]: 1,
      };
    }
    const ally = state.pokemon.get("ally");
    ally?.statusEffects.push(
      { type: StatusType.Paralyzed, remainingTurns: null },
      { type: StatusType.Confused, remainingTurns: 2 },
    );
    useAt(engine, AdventureItemId.BurnHeal, 1, 0);
    expect(ally?.statusEffects).toHaveLength(2);
    const second = buildAdventure(50, 100);
    if (second.state.adventure !== undefined) {
      second.state.adventure.bags[PlayerId.Player1] = { [AdventureItemId.FullHeal]: 1 };
    }
    const secondAlly = second.state.pokemon.get("ally");
    secondAlly?.statusEffects.push(
      { type: StatusType.Paralyzed, remainingTurns: null },
      { type: StatusType.Confused, remainingTurns: 2 },
    );
    useAt(second.engine, AdventureItemId.FullHeal, 1, 0);
    expect(secondAlly?.statusEffects).toEqual([]);
  });

  it("counts only standing Pokémon for a side, never its trainer", () => {
    const { state } = buildAdventure(0, 40);
    expect(countsForSide(state.pokemon.get("ally") ?? MockPokemon.base)).toBe(true);
    expect(countsForSide(state.pokemon.get("trainer") ?? MockPokemon.base)).toBe(false);
    expect(countsForSide(state.pokemon.get("wild") ?? MockPokemon.base)).toBe(false);
  });
});

describe("ballCaptureChance (plan 258)", () => {
  it("always captures with a Master Ball, even at full HP and the lowest catch rate", () => {
    const { state } = buildAdventure(100);
    const wild = state.pokemon.get("wild");
    if (wild !== undefined) {
      wild.catchRate = 3;
      wild.currentHp = wild.maxHp;
    }
    expect(wild && ballCaptureChance(wild, AdventureItemId.MasterBall)).toBe(1);
    expect(wild && ballCaptureChance(wild, AdventureItemId.UltraBall)).toBeLessThan(0.1);
  });

  it("rises as the wild Pokémon weakens, and is nil for an item that is not a ball", () => {
    const { state } = buildAdventure(100);
    const wild = state.pokemon.get("wild");
    if (wild === undefined) {
      throw new Error("wild missing");
    }
    wild.catchRate = 45;
    const healthy = ballCaptureChance(wild, AdventureItemId.PokeBall);
    wild.currentHp = 1;
    const weak = ballCaptureChance(wild, AdventureItemId.PokeBall);

    expect(healthy).toBeGreaterThan(0);
    expect(weak).toBeGreaterThan(healthy);
    expect(weak).toBeLessThanOrEqual(1);
    expect(ballCaptureChance(wild, AdventureItemId.Potion)).toBe(0);
  });
});
