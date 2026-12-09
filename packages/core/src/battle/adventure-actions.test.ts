import { describe, expect, it } from "vitest";
import { AdventureItemId } from "../adventure/battle/adventure-item";
import { ActionKind } from "../enums/action-kind";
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

  it("throws a ball three tiles away at most", () => {
    const { engine, state } = buildAdventure(50);
    const wild = state.pokemon.get("wild");
    if (wild === undefined) {
      throw new Error("wild missing");
    }
    wild.position = { x: 4, y: 0 };
    const kinds = engine.getLegalActions(PlayerId.Player1).map((action) => action.kind);
    expect(kinds).not.toContain(ActionKind.ThrowBall);
  });

  it("captures the last wild mon and wins the battle", () => {
    const { engine, state } = buildAdventure(1);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.ThrowBall,
      pokemonId: "trainer",
      itemId: AdventureItemId.PokeBall,
      targetId: "wild",
    });
    expect(result.success).toBe(true);
    expect(result.events).toContainEqual(
      expect.objectContaining({ type: BattleEventType.BallThrown, captured: true }),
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
      targetId: "ally",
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
      targetId: "ally",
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
      targetId: "wild",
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
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseItem,
      pokemonId: "trainer",
      itemId: AdventureItemId.Potion,
      targetId: "ally",
    });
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

describe("trainer items, range and need (plan 255)", () => {
  function itemTargets(engine: BattleEngine): string[] {
    return engine
      .getLegalActions(PlayerId.Player1)
      .flatMap((action) => (action.kind === ActionKind.UseItem ? [action.targetId] : []));
  }

  it("offers no potion to an ally at full HP", () => {
    const { engine } = buildAdventure(50, 100);
    expect(itemTargets(engine)).toEqual([]);
  });

  it("offers no potion to a hurt ally beyond two tiles", () => {
    const { engine, state } = buildAdventure(50, 40);
    const ally = state.pokemon.get("ally");
    if (ally !== undefined) {
      ally.position = { x: 0, y: 3 };
    }
    expect(itemTargets(engine)).toEqual([]);
  });

  it("offers an Antidote only to a poisoned ally, and cures it", () => {
    const { engine, state } = buildAdventure(50, 100);
    if (state.adventure !== undefined) {
      state.adventure.bags[PlayerId.Player1] = { [AdventureItemId.Antidote]: 1 };
    }
    expect(itemTargets(engine)).toEqual([]);
    const ally = state.pokemon.get("ally");
    ally?.statusEffects.push({ type: StatusType.Poisoned, remainingTurns: null });
    expect(itemTargets(engine)).toEqual(["ally"]);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseItem,
      pokemonId: "trainer",
      itemId: AdventureItemId.Antidote,
      targetId: "ally",
    });
    expect(ally?.statusEffects).toEqual([]);
  });

  it("cures paralysis and confusion together with a Full Heal, never with a Burn Heal", () => {
    const { engine, state } = buildAdventure(50, 100);
    if (state.adventure !== undefined) {
      state.adventure.bags[PlayerId.Player1] = { [AdventureItemId.BurnHeal]: 1 };
    }
    const ally = state.pokemon.get("ally");
    ally?.statusEffects.push(
      { type: StatusType.Paralyzed, remainingTurns: null },
      { type: StatusType.Confused, remainingTurns: 2 },
    );
    expect(itemTargets(engine)).toEqual([]);
    if (state.adventure !== undefined) {
      state.adventure.bags[PlayerId.Player1] = { [AdventureItemId.FullHeal]: 1 };
    }
    expect(itemTargets(engine)).toEqual(["ally"]);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseItem,
      pokemonId: "trainer",
      itemId: AdventureItemId.FullHeal,
      targetId: "ally",
    });
    expect(ally?.statusEffects).toEqual([]);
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
