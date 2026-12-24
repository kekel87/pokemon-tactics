import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { Direction } from "../../enums/direction";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import {
  buildMoveTestEngine,
  MockPokemon,
  playMove,
  setupMove,
  ZERO_STAT_STAGES,
} from "../../testing";

describe("quick-guard", () => {
  it("blocks one attack from any direction", () => {
    const defender = MockPokemon.fresh(MockPokemon.base, {
      id: "defender",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      orientation: Direction.North,
      moveIds: ["quick-guard"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 4 },
      moveIds: ["scratch"],
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([defender, attacker]);
    const defenderHpBefore = state.pokemon.get(defender.id)?.currentHp ?? 0;

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: defender.id,
      moveId: "quick-guard",
      targetPosition: defender.position,
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: defender.id,
      direction: Direction.North,
    });

    const attackResult = engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId: "scratch",
      targetPosition: { x: 3, y: 3 },
    });

    expect(attackResult.events.map((e) => e.type)).toContain(BattleEventType.DefenseTriggered);
    expect(attackResult.events.map((e) => e.type)).not.toContain(BattleEventType.DamageDealt);
    expect(state.pokemon.get(defender.id)?.currentHp).toBe(defenderHpBefore);
  });

  it("consumes the defense after blocking one attack", () => {
    const defender = MockPokemon.fresh(MockPokemon.base, {
      id: "defender",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      orientation: Direction.North,
      moveIds: ["quick-guard"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const attacker = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 4 },
      moveIds: ["scratch"],
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([defender, attacker]);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: defender.id,
      moveId: "quick-guard",
      targetPosition: defender.position,
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: defender.id,
      direction: Direction.North,
    });

    engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: attacker.id,
      moveId: "scratch",
      targetPosition: { x: 3, y: 3 },
    });

    expect(state.pokemon.get(defender.id)?.activeDefense).toBeNull();
  });

  it("second attack goes through after Quick Guard is consumed", () => {
    const defender = MockPokemon.fresh(MockPokemon.base, {
      id: "defender",
      playerId: PlayerId.Player1,
      position: { x: 3, y: 3 },
      orientation: Direction.North,
      moveIds: ["quick-guard"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const attacker1 = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker-1",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 4 },
      moveIds: ["scratch"],
      derivedStats: { movement: 3, jump: 1, initiative: 50 },
    });
    const attacker2 = MockPokemon.fresh(MockPokemon.base, {
      id: "attacker-2",
      playerId: PlayerId.Player2,
      position: { x: 3, y: 2 },
      moveIds: ["scratch"],
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([defender, attacker1, attacker2]);
    const defenderHpBefore = state.pokemon.get(defender.id)?.currentHp ?? 0;

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: defender.id,
      moveId: "quick-guard",
      targetPosition: defender.position,
    });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: defender.id,
      direction: Direction.North,
    });

    const blockedResult = engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: attacker1.id,
      moveId: "scratch",
      targetPosition: { x: 3, y: 3 },
    });
    engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.EndTurn,
      pokemonId: attacker1.id,
      direction: Direction.North,
    });

    const hitResult = engine.submitAction(PlayerId.Player2, {
      kind: ActionKind.UseMove,
      pokemonId: attacker2.id,
      moveId: "scratch",
      targetPosition: { x: 3, y: 3 },
    });

    expect(blockedResult.events.map((e) => e.type)).toContain(BattleEventType.DefenseTriggered);
    expect(blockedResult.events.map((e) => e.type)).not.toContain(BattleEventType.DamageDealt);
    expect(hitResult.events.map((e) => e.type)).toContain(BattleEventType.DamageDealt);
    expect(state.pokemon.get(defender.id)?.currentHp).toBeLessThan(defenderHpBefore);
  });
});

describe("Prévention (quick-guard) stops the whole blow", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const guarded = { activeDefense: { kind: DefensiveKind.QuickGuard, appliedAtAction: 0 } };

  it("no stage is stolen by Clepto-Mânes", () => {
    const statStages = { ...ZERO_STAT_STAGES, attack: 2 };
    const { caster, foe } = playMove("spectral-thief", { foe: { ...guarded, statStages } });

    expect(caster.statStages).toEqual(ZERO_STAT_STAGES);
    expect(foe.statStages).toEqual(statStages);
    expect(foe.currentHp).toBe(400);
    expect(foe.activeDefense).toBeNull();
  });

  it("no plasma falls after Plasma Punch", () => {
    const { caster } = playMove("plasma-fists", { foe: guarded });

    expect(caster.volatileStatuses.some(({ type }) => type === StatusType.IonDeluge)).toBe(false);
  });

  it.each(["overheat", "power-up-punch"])("%s changes nothing to its user", (moveId) => {
    expect(playMove(moveId, { foe: guarded }).caster.statStages).toEqual(ZERO_STAT_STAGES);
  });

  it("no status comes with it", () => {
    const { foe } = playMove("nuzzle", { foe: guarded });

    expect(foe.statusEffects).toEqual([]);
    expect(foe.activeDefense).toBeNull();
  });

  it.each(["super-fang", "final-gambit"])("%s takes no HP and wears it out", (moveId) => {
    const { foe } = playMove(moveId, { foe: guarded });

    expect(foe.currentHp).toBe(400);
    expect(foe.activeDefense).toBeNull();
  });

  it("the second blow of a double goes through, with its poison", () => {
    const { foe } = playMove("twineedle", { foe: guarded });

    expect(foe.currentHp).toBeLessThan(400);
    expect(foe.statusEffects).toHaveLength(1);
  });

  it.each(["double-kick", "triple-axel", "triple-kick", "population-bomb"])(
    "only stops the first blow of %s, and the forecast knows it",
    (moveId) => {
      const { engine } = setupMove(moveId, { foe: guarded });

      expect(engine.isMoveWastedOn("caster", moveId, "foe", true)).toBe(false);
      expect(playMove(moveId, { foe: guarded }).foe.currentHp).toBeLessThan(400);
      expect(
        setupMove("tackle", { foe: guarded }).engine.isMoveWastedOn(
          "caster",
          "tackle",
          "foe",
          true,
        ),
      ).toBe(true);
    },
  );

  it("a status move was never its business", () => {
    const { foe } = playMove("thunder-wave", { foe: guarded });

    expect(foe.statusEffects).toHaveLength(1);
    expect(foe.activeDefense).not.toBeNull();
  });
});
